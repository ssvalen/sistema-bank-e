package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.ApplicationAssignment;
import java.util.List;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda y consulta el historial de responsables, que solo se borra al eliminar al cliente */
public interface AssignmentRepository extends Repository<ApplicationAssignment, Long> {

    ApplicationAssignment save(ApplicationAssignment assignment);

    List<ApplicationAssignment> findByApplicationIdOrderByCreatedAtDescIdDesc(long applicationId);

    @Modifying
    @Query("""
            DELETE FROM ApplicationAssignment h
            WHERE h.applicationId IN (SELECT a.id FROM LoanApplication a WHERE a.clientId = :clientId)
            """)
    void deleteByClient(long clientId);
}
