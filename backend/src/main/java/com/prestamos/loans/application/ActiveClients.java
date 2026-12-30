package com.prestamos.loans.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import org.springframework.stereotype.Component;

/** Hace que los préstamos de un cliente dado de baja se comporten como si no existieran */
@Component
class ActiveClients {

    private final ClientApplications applications;
    private final ClientDirectory clients;

    ActiveClients(ClientApplications applications, ClientDirectory clients) {
        this.applications = applications;
        this.clients = clients;
    }

    void require(long clientId) {
        if (!clients.isActive(clientId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
    }

    void lockOwnerOf(long applicationId) {
        clients.lockActive(applications.clientIdOf(applicationId));
    }

    long requireOwner(Loan loan) {
        long clientId = applications.clientIdOf(loan.applicationId());
        require(clientId);
        return clientId;
    }
}
