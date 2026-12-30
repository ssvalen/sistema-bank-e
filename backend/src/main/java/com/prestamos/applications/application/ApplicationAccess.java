package com.prestamos.applications.application;

import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.util.Objects;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Obtiene solicitudes que no son de un cliente dado de baja y las bloquea siempre en el mismo orden */
@Component
class ApplicationAccess {

    private final ApplicationRepository applications;
    private final ClientDirectory clients;

    ApplicationAccess(ApplicationRepository applications, ClientDirectory clients) {
        this.applications = applications;
        this.clients = clients;
    }

    LoanApplication get(long id) {
        requireVisible(id);
        return find(id);
    }

    /** Bloquea al cliente, si lo tiene, y luego la solicitud, que debe seguir en proceso. */
    @Transactional(propagation = Propagation.MANDATORY)
    public LoanApplication lockInProcess(long id) {
        Long clientId = clientOf(id);
        if (clientId != null) {
            clients.lockActive(clientId);
        }
        LoanApplication application = lockApplication(id);
        // La verificaron mientras se esperaba el bloqueo. Falta bloquear al cliente y ya no se puede hacer en orden.
        if (!Objects.equals(application.clientId(), clientId)) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
        return application;
    }

    /** Como lockInProcess, pero bloquea antes al cliente con el que se va a vincular. */
    @Transactional(propagation = Propagation.MANDATORY)
    public LoanApplication lockToLink(long id, long clientId) {
        requireVisible(id);
        try {
            clients.lockActive(clientId);
        } catch (ApiException ex) {
            throw ApiException.invalidField("clientId", "El cliente no existe");
        }
        return lockApplication(id);
    }

    static void requireVersion(LoanApplication application, int version) {
        if (application.version() != version) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
    }

    private void requireVisible(long id) {
        Long clientId = clientOf(id);
        if (clientId != null && !clients.isActive(clientId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
    }

    private Long clientOf(long id) {
        return applications.findOwner(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND)).clientId();
    }

    private LoanApplication lockApplication(long id) {
        applications.lock(id);
        LoanApplication application = find(id);
        if (application.status() != ApplicationStatus.IN_PROCESS) {
            throw new ApiException(ErrorCode.APPLICATION_ALREADY_DECIDED);
        }
        return application;
    }

    private LoanApplication find(long id) {
        return applications.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
