package com.prestamos.applications.application;

import com.prestamos.applications.domain.Applicant;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.NewApplication;
import com.prestamos.applications.persistence.ApplicantRepository;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.loans.LoanOpening;
import com.prestamos.loans.OpenLoanCommand;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registra, verifica y decide solicitudes, y al aprobar abre el préstamo en la misma transacción */
@Service
@RetryOnDeadlock
public class ApplicationService {

    private static final int MAX_IN_PROCESS = 5;

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final ProductRepository products;
    private final ApplicationAccess access;
    private final ApplicationDescriber describer;
    private final ClientDirectory clients;
    private final LoanOpening loanOpening;
    private final Clock clock;

    ApplicationService(ApplicationRepository applications, ApplicantRepository applicants, ProductRepository products,
            ApplicationAccess access, ApplicationDescriber describer, ClientDirectory clients,
            LoanOpening loanOpening, Clock clock) {
        this.applications = applications;
        this.applicants = applicants;
        this.products = products;
        this.access = access;
        this.describer = describer;
        this.clients = clients;
        this.loanOpening = loanOpening;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ApplicationDetails> list(long clientId, ApplicationStatus status) {
        if (!clients.isActive(clientId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        return describer.describe(applications.findByClient(clientId, status));
    }

    @Transactional(readOnly = true)
    public ApplicationDetails get(long id) {
        return describer.describe(access.get(id));
    }

    @Transactional
    public ApplicationDetails create(NewApplication data, long userId) {
        clients.lockActive(data.clientId());
        LoanProduct product = products.findById(data.productId())
                .orElseThrow(() -> ApiException.invalidField("productId", "El producto no existe"));
        if (!product.active()) {
            throw new ApiException(ErrorCode.PRODUCT_INACTIVE);
        }
        requireWithinLimits(product, data.requestedAmount(), data.requestedTerm());
        requireRoomForAnother(data.clientId());
        return describer.describe(applications.saveAndFlush(new LoanApplication(data, product, userId, now())));
    }

    // La tasa y los límites son los guardados en la solicitud, aunque el modelo haya cambiado.
    @Transactional
    public ApplicationDetails approve(long id, int version, BigDecimal amount, int termMonths, String comment,
            long userId) {
        LoanApplication application = lockToDecide(id, version, userId);
        if (!application.isVerified()) {
            throw new ApiException(ErrorCode.APPLICANT_NOT_VERIFIED);
        }
        if (amount.compareTo(application.requestedAmount()) > 0) {
            throw ApiException.invalidField("approvedAmount", "No puede superar el monto solicitado");
        }
        if (amount.compareTo(application.minAmount()) < 0) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS, String.format(Locale.US,
                    "El monto debe ser de al menos Q%,.2f", application.minAmount()));
        }
        requireTerm(termMonths, application.minTerm(), application.maxTerm());
        application.approve(comment, userId, now());
        applications.flush();
        loanOpening.open(new OpenLoanCommand(id, amount, application.annualRate(), termMonths, LocalDate.now(clock)));
        return describer.describe(application);
    }

    @Transactional
    public ApplicationDetails reject(long id, int version, String reason, long userId) {
        LoanApplication application = lockToDecide(id, version, userId);
        application.reject(reason, userId, now());
        applications.flush();
        return describer.describe(application);
    }

    // La vinculación es definitiva, por eso se comprueba con el cliente y la solicitud bloqueados.
    @Transactional
    public VerifiedApplication verify(long id, int version, long clientId, long userId) {
        LoanApplication application = access.lockToLink(id, clientId);
        requireAssignee(application, userId, "Solo puede verificar la solicitud quien la tiene asignada");
        if (application.isVerified()) {
            throw new ApiException(ErrorCode.ALREADY_VERIFIED);
        }
        ApplicationAccess.requireVersion(application, version);
        requireRoomForAnother(clientId);
        Applicant applicant = applicants.findById(id).orElseThrow();
        boolean documentMatches = clients.findActive(applicant.documentType(), applicant.documentNumber())
                .filter(match -> match == clientId).isPresent();
        application.verify(clientId);
        applicant.verify(userId, now());
        applications.flush();
        return new VerifiedApplication(describer.describe(application), documentMatches);
    }

    private LoanApplication lockToDecide(long id, int version, long userId) {
        LoanApplication application = access.lockInProcess(id);
        requireAssignee(application, userId, ErrorCode.NOT_ASSIGNEE.title());
        ApplicationAccess.requireVersion(application, version);
        return application;
    }

    private static void requireAssignee(LoanApplication application, long userId, String detail) {
        if (!application.isAssignedTo(userId)) {
            throw new ApiException(ErrorCode.NOT_ASSIGNEE, detail);
        }
    }

    // Se cuenta con el cliente bloqueado para que dos operaciones simultáneas no superen el tope.
    private void requireRoomForAnother(long clientId) {
        if (applications.countByClientIdAndStatus(clientId, ApplicationStatus.IN_PROCESS) >= MAX_IN_PROCESS) {
            throw new ApiException(ErrorCode.TOO_MANY_OPEN_APPLICATIONS, "El cliente ya tiene " + MAX_IN_PROCESS
                    + " solicitudes en proceso. Decida alguna antes de registrar otra");
        }
    }

    static void requireWithinLimits(LoanProduct product, BigDecimal amount, int termMonths) {
        if (!product.allowsAmount(amount)) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS, String.format(Locale.US,
                    "El monto debe estar entre Q%,.2f y Q%,.2f", product.minAmount(), product.maxAmount()));
        }
        requireTerm(termMonths, product.minTerm(), product.maxTerm());
    }

    private static void requireTerm(int months, int min, int max) {
        if (months < min || months > max) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS,
                    String.format("El plazo debe estar entre %d y %d meses", min, max));
        }
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }
}
