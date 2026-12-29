package com.prestamos.payments.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda pagos y los consulta por préstamo o por clave de idempotencia */
public interface PaymentRepository extends Repository<Payment, Long> {

    Payment save(Payment payment);

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    @Query("""
            SELECT p FROM Payment p JOIN FETCH p.allocations
            WHERE p.loanId = :loanId
            ORDER BY p.paidAt DESC, p.id DESC
            """)
    List<Payment> findAllByLoan(long loanId);
}
