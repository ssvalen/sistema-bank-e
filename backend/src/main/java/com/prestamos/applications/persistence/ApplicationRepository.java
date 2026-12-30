package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/** Consulta, bloquea y borra las solicitudes de un cliente */
public interface ApplicationRepository extends JpaRepository<LoanApplication, Long> {

    @Query("""
            SELECT a FROM LoanApplication a
            WHERE a.clientId = :clientId AND (:status IS NULL OR a.status = :status)
            ORDER BY a.createdAt DESC, a.id DESC
            """)
    List<LoanApplication> findByClient(long clientId, ApplicationStatus status);

    int countByClientIdAndStatus(long clientId, ApplicationStatus status);

    // Solicitudes del portal que nadie ha atendido.
    int countByStatusAndClientIdIsNullAndAssignedToIsNull(ApplicationStatus status);

    @Query("SELECT a.id FROM LoanApplication a WHERE a.clientId = :clientId ORDER BY a.id")
    List<Long> findIdsByClient(long clientId);

    // No carga la entidad porque se lee después de bloquear al cliente, con su estado actual.
    @Query("SELECT a.clientId FROM LoanApplication a WHERE a.id = :id")
    Optional<Long> findClientId(long id);

    // Distingue una solicitud sin cliente de una que no existe.
    @Query("""
            SELECT new com.prestamos.applications.persistence.ApplicationOwner(a.clientId)
            FROM LoanApplication a WHERE a.id = :id
            """)
    Optional<ApplicationOwner> findOwner(long id);

    // Devuelve solo el id porque la entidad se lee después del bloqueo, con su estado actual.
    @Query(nativeQuery = true, value = "SELECT id FROM loan_application WITH (UPDLOCK, ROWLOCK) WHERE id = :id")
    Optional<Long> lock(long id);

    @Modifying
    @Query("DELETE FROM LoanApplication a WHERE a.clientId = :clientId")
    int deleteByClient(long clientId);
}
