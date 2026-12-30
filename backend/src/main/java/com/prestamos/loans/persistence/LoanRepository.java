package com.prestamos.loans.persistence;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Consulta los préstamos y los bloquea para que sus pagos no se crucen */
public interface LoanRepository extends Repository<Loan, Long> {

    Loan save(Loan loan);

    Optional<Loan> findById(long id);

    void flush();

    /** Cuotas que dejaron de estar vigentes después de esa versión. */
    @Query("SELECT i FROM Installment i WHERE i.loan.id = :loanId AND i.versionTo = :version ORDER BY i.number")
    List<Installment> findClosedAfter(long loanId, int version);

    @Query("SELECT i FROM Installment i WHERE i.id IN :ids")
    List<Installment> findInstallments(Collection<Long> ids);

    @Query("SELECT l FROM Loan l JOIN FETCH l.installments WHERE l.id = :id")
    Optional<Loan> findWithInstallments(long id);

    @Query("SELECT l.applicationId FROM Loan l WHERE l.id = :id")
    Optional<Long> findApplicationId(long id);

    // Sin las cuotas: se leen después, cuando el bloqueo ya está concedido.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Loan l WHERE l.id = :id")
    Optional<Loan> findLocked(long id);

    @Query("""
            SELECT l FROM Loan l JOIN FETCH l.installments
            WHERE l.applicationId IN :applicationIds
            """)
    List<Loan> findAllWithInstallments(Collection<Long> applicationIds);

    int countByApplicationIdIn(Collection<Long> applicationIds);

    boolean existsByApplicationIdInAndStatus(Collection<Long> applicationIds, LoanStatus status);

    @Query("""
            SELECT new com.prestamos.loans.persistence.LoanReference(
                l.applicationId, l.id, l.principal, l.termMonths) FROM Loan l
            WHERE l.applicationId IN :applicationIds
            """)
    List<LoanReference> findReferences(Collection<Long> applicationIds);
}
