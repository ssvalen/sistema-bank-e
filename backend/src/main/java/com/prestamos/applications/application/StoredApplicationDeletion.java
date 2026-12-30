package com.prestamos.applications.application;

import com.prestamos.applications.ApplicationDeletion;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.AssignmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Borra las solicitudes de un cliente y su historial dentro de la transacción que lo elimina */
@Service
class StoredApplicationDeletion implements ApplicationDeletion {

    private final ApplicationRepository applications;
    private final AssignmentRepository assignments;

    StoredApplicationDeletion(ApplicationRepository applications, AssignmentRepository assignments) {
        this.applications = applications;
        this.assignments = assignments;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public int deleteAll(long clientId) {
        assignments.deleteByClient(clientId);
        return applications.deleteByClient(clientId);
    }
}
