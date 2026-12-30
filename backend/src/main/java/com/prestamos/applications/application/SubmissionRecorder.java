package com.prestamos.applications.application;

import com.prestamos.applications.domain.Applicant;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.NewApplication;
import com.prestamos.applications.domain.Submission;
import com.prestamos.applications.domain.TrackingCode;
import com.prestamos.applications.persistence.ApplicantRepository;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.error.OutcomeUnknownException;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import com.prestamos.shared.persistence.RetryOnDeadlock.DeadlockVictim;
import com.prestamos.shared.user.StaffDirectory;
import java.sql.SQLTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionTimedOutException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** Guarda cada envío del portal una sola vez y renueva el código de los que se repiten */
@Service
class SubmissionRecorder {

    /** Plazo total de un envío, con sus reintentos. */
    static final Duration LIMIT = Duration.ofSeconds(10);

    private static final int MAX_ATTEMPTS = 6;
    private static final String UNIQUE_SUBMISSION = "uq_applicant_submission_hash";

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final ProductRepository products;
    private final StaffDirectory staff;
    private final PortalSettings settings;
    private final PrivacyNotice notice;
    private final PlatformTransactionManager transactions;
    private final Clock clock;

    SubmissionRecorder(ApplicationRepository applications, ApplicantRepository applicants, ProductRepository products,
            StaffDirectory staff, PortalSettings settings, PrivacyNotice notice,
            PlatformTransactionManager transactions, Clock clock) {
        this.applications = applications;
        this.applicants = applicants;
        this.products = products;
        this.staff = staff;
        this.settings = settings;
        this.notice = notice;
        this.transactions = transactions;
        this.clock = clock;
    }

    // No usa RetryOnDeadlock porque cada reintento estrenaría un plazo y alargaría la espera del visitante.
    public PortalReceipt record(Submission submission) {
        Instant deadline = clock.instant().plus(LIMIT);
        for (int attempt = 1;; attempt++) {
            try {
                return within(deadline).execute(status -> save(submission));
            } catch (ApiException ex) {
                throw ex;
            } catch (RuntimeException ex) {
                boolean deadlock = DeadlockVictim.isCauseOf(ex);
                if (isTimeout(ex) || !clock.instant().isBefore(deadline) || deadlock && attempt == MAX_ATTEMPTS) {
                    throw new OutcomeUnknownException(
                            "No se pudo confirmar el envío a tiempo. Repítalo con la misma clave", ex);
                }
                if (attempt == MAX_ATTEMPTS || !deadlock && !isRepeatedKey(ex)) {
                    throw ex;
                }
            }
        }
    }

    // Hibernate da a cada consulta el tiempo que queda, y el controlador cancela en SQL Server la que lo supera,
    // también si solo espera un bloqueo.
    private TransactionTemplate within(Instant deadline) {
        TransactionTemplate transaction = new TransactionTemplate(transactions);
        long millis = Duration.between(clock.instant(), deadline).toMillis();
        transaction.setTimeout(Math.max(1, (int) Math.ceil(millis / 1000.0)));
        return transaction;
    }

    private static boolean isTimeout(Throwable failure) {
        for (Throwable t = failure; t != null; t = t.getCause()) {
            if (t instanceof QueryTimeoutException || t instanceof TransactionTimedOutException
                    || t instanceof SQLTimeoutException) {
                return true;
            }
        }
        return false;
    }

    // Respaldo del bloqueo de la clave: si aun así chocan dos envíos, el segundo intento encuentra el primero.
    private static boolean isRepeatedKey(RuntimeException failure) {
        return failure instanceof DataIntegrityViolationException ex
                && String.valueOf(ex.getMostSpecificCause().getMessage()).contains(UNIQUE_SUBMISSION);
    }

    // Nunca consulta clientes: ni la respuesta ni su tiempo dependen de que el documento exista.
    // La clave va primero para poder repetir un envío aunque el portal, el aviso o el modelo hayan cambiado.
    // Queda bloqueada hasta el final: un segundo envío simultáneo no debe encontrar el portal lleno por el primero.
    private PortalReceipt save(Submission submission) {
        TrackingCode code = TrackingCode.generate();
        Applicant previous = applicants.lockSubmission(submission.keyHash())
                .flatMap(applicants::findById).orElse(null);
        if (previous != null) {
            if (!previous.isRepeatedBy(submission)) {
                throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED, "La clave de envío ya se usó con otros datos");
            }
            previous.replaceCode(code);
            return new PortalReceipt(previous.applicationId(), code, true);
        }
        if (!hasRoom()) {
            throw new ApiException(ErrorCode.PORTAL_FULL);
        }
        if (!notice.version().equals(submission.privacyVersion())) {
            throw new ApiException(ErrorCode.PRIVACY_NOTICE_CHANGED);
        }
        long id = create(submission.application());
        applicants.saveAndFlush(new Applicant(id, code, submission));
        return new PortalReceipt(id, code, false);
    }

    // Se cuenta sin bloquear: varios envíos a la vez pueden superar el tope por unas pocas solicitudes.
    @RetryOnDeadlock
    @Transactional(readOnly = true)
    public boolean hasRoom() {
        return applications.countByStatusAndClientIdIsNullAndAssignedToIsNull(ApplicationStatus.IN_PROCESS)
                < settings.maxPending();
    }

    private long create(NewApplication data) {
        LoanProduct product = products.findById(data.productId())
                .filter(LoanProduct::active)
                .orElseThrow(() -> new ApiException(ErrorCode.PRODUCT_INACTIVE, "El modelo no está disponible"));
        ApplicationService.requireWithinLimits(product, data.requestedAmount(), data.requestedTerm());
        return applications.saveAndFlush(new LoanApplication(data, product, staff.publicPortalId(),
                clock.instant().truncatedTo(ChronoUnit.MILLIS))).id();
    }
}
