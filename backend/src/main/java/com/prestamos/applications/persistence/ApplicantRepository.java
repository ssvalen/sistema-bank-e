package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.Applicant;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda y consulta los datos declarados en el portal, que solo se borran al eliminar al cliente */
public interface ApplicantRepository extends Repository<Applicant, Long> {

    Applicant saveAndFlush(Applicant applicant);

    Optional<Applicant> findById(long applicationId);

    // Bloquea también una clave que aún no existe para que la repetición espere a que termine el primer envío.
    // Sin la conversión, el parámetro llegaría como NVARCHAR y se bloquearía más que esa clave.
    @Query(nativeQuery = true, value = """
            SELECT application_id FROM applicant WITH (UPDLOCK, HOLDLOCK)
            WHERE submission_hash = CAST(:submissionHash AS CHAR(64))
            """)
    Optional<Long> lockSubmission(String submissionHash);

    @Query("SELECT d.applicationId FROM Applicant d WHERE d.trackingHash = :trackingHash")
    Optional<Long> findApplicationId(String trackingHash);

    @Modifying
    @Query("""
            DELETE FROM Applicant d
            WHERE d.applicationId IN (SELECT a.id FROM LoanApplication a WHERE a.clientId = :clientId)
            """)
    void deleteByClient(long clientId);
}
