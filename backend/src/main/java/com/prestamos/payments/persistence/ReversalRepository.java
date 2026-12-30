package com.prestamos.payments.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Guarda los reversos y los consulta por pago, por préstamo o por clave de idempotencia */
public interface ReversalRepository extends Repository<PaymentReversal, Long> {

    PaymentReversal save(PaymentReversal reversal);

    Optional<PaymentReversal> findByIdempotencyKey(String idempotencyKey);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Optional<PaymentReversal> findByPaymentId(long paymentId);

    boolean existsByPaymentId(long paymentId);

    @Query("SELECT r FROM PaymentReversal r JOIN Payment p ON p.id = r.paymentId WHERE p.loanId = :loanId")
    List<PaymentReversal> findAllByLoan(long loanId);
}
