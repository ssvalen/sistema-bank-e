package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationService;
import com.prestamos.applications.application.PortalService;
import com.prestamos.applications.application.VerifiedApplication;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.user.CurrentUser;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Permite al personal revisar los datos declarados en el portal y vincular la solicitud a un cliente */
@RestController
@RequestMapping("/api/v1/applications/{id}")
class ApplicantController {

    private static final Logger log = LoggerFactory.getLogger(ApplicantController.class);

    private final PortalService portal;
    private final ApplicationService applications;
    private final CurrentUser currentUser;

    ApplicantController(PortalService portal, ApplicationService applications, CurrentUser currentUser) {
        this.portal = portal;
        this.applications = applications;
        this.currentUser = currentUser;
    }

    @GetMapping("/applicant")
    ResponseEntity<ApplicantResponse> applicant(@PathVariable long id) {
        return portal.applicant(id).map(ApplicantResponse::from).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    // Se registra aquí, con la transacción ya confirmada o revertida.
    @PostMapping("/verify")
    ApplicationResponse verify(@PathVariable long id, @Valid @RequestBody Verification input) {
        long userId = currentUser.id();
        try {
            VerifiedApplication verified = applications.verify(id, input.version(), input.clientId(), userId);
            log.info("Verificación de solicitud: result=VERIFIED user={} application={} client={} documentMatches={}",
                    userId, id, input.clientId(), verified.documentMatches());
            return ApplicationResponse.from(verified.details(), userId);
        } catch (RuntimeException ex) {
            log.warn("Verificación de solicitud: result={} user={} application={}",
                    ex instanceof ApiException api ? api.code() : "ERROR", userId, id);
            throw ex;
        }
    }
}
