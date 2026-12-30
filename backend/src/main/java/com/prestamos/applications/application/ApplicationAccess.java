package com.prestamos.applications.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Obtiene solicitudes de clientes activos, bloqueadas en el orden acordado cuando se van a cambiar */
@Component
class ApplicationAccess {

    private final ApplicationRepository applications;
    private final ClientApplications clientApplications;
    private final ClientDirectory clients;

    ApplicationAccess(ApplicationRepository applications, ClientApplications clientApplications,
            ClientDirectory clients) {
        this.applications = applications;
        this.clientApplications = clientApplications;
        this.clients = clients;
    }

    LoanApplication get(long id) {
        if (!clients.isActive(clientApplications.clientIdOf(id))) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        return find(id);
    }

    /** Bloquea al cliente y luego la solicitud, que debe seguir en proceso. */
    @Transactional(propagation = Propagation.MANDATORY)
    public LoanApplication lockInProcess(long id) {
        clients.lockActive(clientApplications.clientIdOf(id));
        applications.lock(id);
        LoanApplication application = find(id);
        if (application.status() != ApplicationStatus.IN_PROCESS) {
            throw new ApiException(ErrorCode.APPLICATION_ALREADY_DECIDED);
        }
        return application;
    }

    static void requireVersion(LoanApplication application, int version) {
        if (application.version() != version) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
    }

    private LoanApplication find(long id) {
        return applications.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
