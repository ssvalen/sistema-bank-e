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
import com.prestamos.shared.persistence.RetryOnDeadlock;
import com.prestamos.shared.user.StaffDirectory;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Guarda cada envío del portal una sola vez y renueva el código de los que se repiten */
@Service
@RetryOnDeadlock
class SubmissionRecorder {

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final ProductRepository products;
    private final StaffDirectory staff;
    private final PortalSettings settings;
    private final PrivacyNotice notice;
    private final Clock clock;

    SubmissionRecorder(ApplicationRepository applications, ApplicantRepository applicants, ProductRepository products,
            StaffDirectory staff, PortalSettings settings, PrivacyNotice notice, Clock clock) {
        this.applications = applications;
        this.applicants = applicants;
        this.products = products;
        this.staff = staff;
        this.settings = settings;
        this.notice = notice;
        this.clock = clock;
    }

    // Nunca consulta clientes: ni la respuesta ni su tiempo dependen de que el documento exista.
    // La clave va primero para poder repetir un envío aunque el portal, el aviso o el modelo hayan cambiado.
    // Queda bloqueada hasta el final: un segundo envío simultáneo no debe encontrar el portal lleno por el primero.
    @Transactional
    public PortalReceipt record(Submission submission) {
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
