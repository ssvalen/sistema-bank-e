package com.prestamos.applications.api;

import com.prestamos.applications.application.CatalogService;
import com.prestamos.applications.application.PortalReceipt;
import com.prestamos.applications.application.PortalService;
import com.prestamos.applications.domain.PublicStatus;
import com.prestamos.applications.domain.TrackingCode;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.OutcomeUnknownException;
import com.prestamos.shared.web.IdempotencyKey;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende a los visitantes sin cuenta, que envían una solicitud y consultan su avance */
@RestController
@RequestMapping("/api/v1/public")
class PortalController {

    private static final Logger log = LoggerFactory.getLogger(PortalController.class);

    private final PortalService portal;
    private final CatalogService catalog;

    PortalController(PortalService portal, CatalogService catalog) {
        this.portal = portal;
        this.catalog = catalog;
    }

    @GetMapping("/info")
    PortalInfoResponse info() {
        return PortalInfoResponse.from(portal.info());
    }

    @GetMapping("/products")
    List<ProductController.Product> products() {
        return catalog.active().stream().map(ProductController.Product::from).toList();
    }

    // Se registra con la transacción ya confirmada, sin el código, la clave ni los datos declarados.
    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    TrackingCodeMessage submit(@RequestHeader(IdempotencyKey.HEADER) String key,
            @Valid @RequestBody PublicApplicationInput input) {
        UUID submissionKey = IdempotencyKey.parse(key);
        try {
            PortalReceipt receipt = portal.submit(input.submission(submissionKey));
            log.info("Solicitud del portal: result={} application={}",
                    receipt.replayed() ? "REPLAYED" : "RECEIVED", receipt.applicationId());
            return new TrackingCodeMessage(receipt.code().formatted());
        } catch (RuntimeException ex) {
            log.warn("Solicitud del portal: result={}", ex instanceof ApiException api ? api.code()
                    : ex instanceof OutcomeUnknownException ? "TIMEOUT" : "ERROR");
            throw ex;
        }
    }

    // Es POST para que el código viaje en el cuerpo y no quede en registros de direcciones.
    @PostMapping("/applications/status")
    Status status(@Valid @RequestBody TrackingCodeMessage input) {
        return new Status(portal.status(TrackingCode.parse(input.trackingCode())));
    }

    /** Avance general de la solicitud consultada */
    record Status(PublicStatus status) {}
}
