package com.prestamos.payments.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda pagos y los consulta por préstamo o por clave de idempotencia */
public interface PaymentRepository extends Repository<Payment, Long> {

    Payment save(Payment payment);

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Optional<Payment> findByIdAndLoanId(long id, long loanId);

    /** El id del último pago sin revertir. Se ordena por id porque el reloj del servidor puede retroceder. */
    @Query("""
            SELECT p.id FROM Payment p
            WHERE p.loanId = :loanId
                AND NOT EXISTS (SELECT r.id FROM PaymentReversal r WHERE r.paymentId = p.id)
            ORDER BY p.id DESC LIMIT 1
            """)
    Optional<Long> findLastInForce(long loanId);

    /** Cuántos pagos de ese tipo siguen al indicado, revertidos o no, en el orden de findLastInForce. */
    @Query("""
            SELECT COUNT(p) FROM Payment p
            WHERE p.loanId = :loanId AND p.kind = :kind AND p.id > :id
            """)
    long countLater(long loanId, PaymentKind kind, long id);

    // LEFT, porque un abono a capital no tiene distribución.
    @Query("""
            SELECT p FROM Payment p LEFT JOIN FETCH p.allocations
            WHERE p.loanId = :loanId
            ORDER BY p.paidAt DESC, p.id DESC
            """)
    List<Payment> findAllByLoan(long loanId);
}
