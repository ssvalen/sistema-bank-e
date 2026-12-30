package com.prestamos.applications.application;

import com.prestamos.applications.domain.Applicant;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.NewApplication;
import com.prestamos.applications.domain.PublicStatus;
import com.prestamos.applications.domain.TrackingCode;
import com.prestamos.applications.persistence.ApplicantRepository;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.clients.domain.ClientData;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import com.prestamos.shared.user.StaffDirectory;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Recibe las solicitudes del portal público y muestra al personal lo que declaró cada solicitante */
@Service
@RetryOnDeadlock
public class PortalService {

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final ProductRepository products;
    private final ApplicationAccess access;
    private final ClientDirectory clients;
    private final StaffDirectory staff;
    private final Clock clock;

    PortalService(ApplicationRepository applications, ApplicantRepository applicants, ProductRepository products,
            ApplicationAccess access, ClientDirectory clients, StaffDirectory staff, Clock clock) {
        this.applications = applications;
        this.applicants = applicants;
        this.products = products;
        this.access = access;
        this.clients = clients;
        this.staff = staff;
        this.clock = clock;
    }

    /** Solicitud recibida y el código que solo se conoce en este momento */
    public record Receipt(long applicationId, TrackingCode code) {}

    // Nunca consulta clientes: ni la respuesta ni su tiempo dependen de que el documento exista.
    @Transactional
    public Receipt submit(NewApplication data, ClientData declared) {
        LoanProduct product = products.findById(data.productId())
                .filter(LoanProduct::active)
                .orElseThrow(() -> new ApiException(ErrorCode.PRODUCT_INACTIVE, "El modelo no está disponible"));
        ApplicationService.requireWithinLimits(product, data.requestedAmount(), data.requestedTerm());
        LoanApplication application = applications.saveAndFlush(new LoanApplication(data, product,
                staff.publicPortalId(), clock.instant().truncatedTo(ChronoUnit.MILLIS)));
        TrackingCode code = TrackingCode.generate();
        applicants.save(new Applicant(application.id(), code.hash(), declared));
        return new Receipt(application.id(), code);
    }

    @Transactional(readOnly = true)
    public PublicStatus status(TrackingCode code) {
        long id = applicants.findApplicationId(code.hash())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        return PublicStatus.of(access.get(id));
    }

    @Transactional(readOnly = true)
    public ApplicantDetails applicant(long applicationId) {
        access.get(applicationId);
        Applicant applicant = applicants.findById(applicationId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        Long verifiedBy = applicant.verifiedBy();
        Map<Long, String> names = staff.displayNames(verifiedBy == null ? List.of() : List.of(verifiedBy));
        return new ApplicantDetails(applicant, names.get(verifiedBy),
                clients.findActive(applicant.documentType(), applicant.documentNumber()).orElse(null));
    }
}
