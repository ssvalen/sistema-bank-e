package com.prestamos.clients.application;

import com.prestamos.clients.ClientDirectory;
import com.prestamos.clients.persistence.ClientRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Comprueba y bloquea clientes activos, un cliente con baja lógica cuenta como inexistente */
@Service
class ActiveClientDirectory implements ClientDirectory {

    private final ClientRepository clients;

    ActiveClientDirectory(ClientRepository clients) {
        this.clients = clients;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isActive(long clientId) {
        return clients.existsByIdAndDeletedAtIsNull(clientId);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void lockActive(long clientId) {
        clients.lockActive(clientId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
