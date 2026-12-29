package com.prestamos.applications.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.NewApplication;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.loans.ClientLoans;
import com.prestamos.loans.LoanOpening;
import com.prestamos.loans.OpenLoanCommand;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import com.prestamos.shared.user.UserDirectory;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registra y decide solicitudes, al aprobar abre el préstamo en la misma transacción */
@Service
@RetryOnDeadlock
public class ApplicationService {

    private static final int MAX_IN_PROCESS = 5;

    private final ApplicationRepository applications;
    private final ProductRepository products;
    private final ClientApplications clientApplications;
    private final ClientDirectory clients;
    private final LoanOpening loanOpening;
    private final ClientLoans loans;
    private final UserDirectory users;
    private final Clock clock;

    ApplicationService(ApplicationRepository applications, ProductRepository products,
            ClientApplications clientApplications, ClientDirectory clients, LoanOpening loanOpening,
            ClientLoans loans, UserDirectory users, Clock clock) {
        this.applications = applications;
        this.products = products;
        this.clientApplications = clientApplications;
        this.clients = clients;
        this.loanOpening = loanOpening;
        this.loans = loans;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<LoanProduct> products() {
        return products.findAllByOrderById();
    }

    @Transactional(readOnly = true)
    public List<ApplicationDetails> list(long clientId, ApplicationStatus status) {
        if (!clients.isActive(clientId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        List<LoanApplication> found = applications.findByClient(clientId, status);
        Map<Long, String> names = found.stream()
                .map(LoanApplication::decidedBy)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toMap(Function.identity(), users::displayName));
        Map<Long, Long> loanIds = loans.findLoanIds(found.stream()
                .filter(application -> application.status() == ApplicationStatus.APPROVED)
                .map(LoanApplication::id)
                .toList());
        return found.stream()
                .map(application -> new ApplicationDetails(application, names.get(application.decidedBy()),
                        loanIds.get(application.id())))
                .toList();
    }

    @Transactional
    public ApplicationDetails create(NewApplication data, long userId) {
        clients.lockActive(data.clientId());
        LoanProduct product = products.findById(data.productId())
                .orElseThrow(() -> ApiException.invalidField("productId", "El producto no existe"));
        requireWithinLimits(product, data.requestedAmount(), data.requestedTerm());
        // Se cuenta con el cliente bloqueado para que dos altas simultáneas no superen el tope.
        if (applications.countByClientIdAndStatus(data.clientId(), ApplicationStatus.IN_PROCESS) >= MAX_IN_PROCESS) {
            throw new ApiException(ErrorCode.TOO_MANY_OPEN_APPLICATIONS, "El cliente ya tiene " + MAX_IN_PROCESS
                    + " solicitudes en proceso. Decida alguna antes de registrar otra");
        }
        return new ApplicationDetails(
                applications.saveAndFlush(new LoanApplication(data, product, userId, now())), null, null);
    }

    @Transactional
    public ApplicationDetails approve(long id, int version, BigDecimal amount, int termMonths, String comment,
            long userId) {
        LoanApplication application = lockInProcess(id, version);
        LoanProduct product = products.findById(application.productId()).orElseThrow();
        requireWithinLimits(product, amount, termMonths);
        if (amount.compareTo(application.requestedAmount()) > 0) {
            throw ApiException.invalidField("approvedAmount", "No puede superar el monto solicitado");
        }
        application.approve(comment, userId, now());
        applications.flush();
        long loanId = loanOpening.open(new OpenLoanCommand(id, amount, product.annualRate(), termMonths,
                LocalDate.now(clock)));
        return new ApplicationDetails(application, users.displayName(userId), loanId);
    }

    @Transactional
    public ApplicationDetails reject(long id, int version, String reason, long userId) {
        LoanApplication application = lockInProcess(id, version);
        application.reject(reason, userId, now());
        applications.flush();
        return new ApplicationDetails(application, users.displayName(userId), null);
    }

    private LoanApplication lockInProcess(long id, int version) {
        clients.lockActive(clientApplications.clientIdOf(id));
        LoanApplication application = applications.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (application.status() != ApplicationStatus.IN_PROCESS) {
            throw new ApiException(ErrorCode.APPLICATION_ALREADY_DECIDED);
        }
        if (application.version() != version) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
        return application;
    }

    private static void requireWithinLimits(LoanProduct product, BigDecimal amount, int termMonths) {
        if (!product.allowsAmount(amount)) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS, String.format(Locale.US,
                    "El monto debe estar entre Q%,.2f y Q%,.2f", product.minAmount(), product.maxAmount()));
        }
        if (!product.allowsTerm(termMonths)) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS, String.format(
                    "El plazo debe estar entre %d y %d meses", product.minTerm(), product.maxTerm()));
        }
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }
}
