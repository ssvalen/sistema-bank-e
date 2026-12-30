package com.prestamos.applications.application;

import com.prestamos.applications.ApplicationDeletion;
import com.prestamos.applications.persistence.ApplicantRepository;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.AssignmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Borra las solicitudes de un cliente, su historial y sus datos declarados en la transacción que lo elimina */
@Service
class StoredApplicationDeletion implements ApplicationDeletion {

    private final ApplicationRepository applications;
    private final AssignmentRepository assignments;
    private final ApplicantRepository applicants;

    StoredApplicationDeletion(ApplicationRepository applications, AssignmentRepository assignments,
            ApplicantRepository applicants) {
        this.applications = applications;
        this.assignments = assignments;
        this.applicants = applicants;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public int deleteAll(long clientId) {
        assignments.deleteByClient(clientId);
        applicants.deleteByClient(clientId);
        return applications.deleteByClient(clientId);
    }
}
