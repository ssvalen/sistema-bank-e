package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.Applicant;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda y consulta los datos declarados en el portal, que solo se borran al eliminar al cliente */
public interface ApplicantRepository extends Repository<Applicant, Long> {

    Applicant save(Applicant applicant);

    Optional<Applicant> findById(long applicationId);

    @Query("SELECT d.applicationId FROM Applicant d WHERE d.trackingHash = :trackingHash")
    Optional<Long> findApplicationId(String trackingHash);

    @Modifying
    @Query("""
            DELETE FROM Applicant d
            WHERE d.applicationId IN (SELECT a.id FROM LoanApplication a WHERE a.clientId = :clientId)
            """)
    void deleteByClient(long clientId);
}
