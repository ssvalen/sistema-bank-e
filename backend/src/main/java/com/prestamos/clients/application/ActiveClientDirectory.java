package com.prestamos.clients.application;

import com.prestamos.clients.ClientDirectory;
import com.prestamos.clients.domain.DocumentType;
import com.prestamos.clients.persistence.ClientRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Comprueba y bloquea clientes activos, y trata como inexistente a quien tiene la baja lógica */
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
    @Transactional(readOnly = true)
    public Optional<Long> findActive(DocumentType documentType, String documentNumber) {
        return clients.findActiveId(documentType, documentNumber);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void lockActive(long clientId) {
        clients.lockActive(clientId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
