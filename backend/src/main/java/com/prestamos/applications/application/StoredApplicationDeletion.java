package com.prestamos.applications.application;

import com.prestamos.applications.ApplicationDeletion;
import com.prestamos.applications.persistence.ApplicationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Borra las solicitudes de un cliente dentro de la transacción que lo elimina */
@Service
class StoredApplicationDeletion implements ApplicationDeletion {

    private final ApplicationRepository applications;

    StoredApplicationDeletion(ApplicationRepository applications) {
        this.applications = applications;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public int deleteAll(long clientId) {
        return applications.deleteByClient(clientId);
    }
}
