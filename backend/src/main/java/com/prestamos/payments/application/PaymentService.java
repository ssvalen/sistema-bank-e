package com.prestamos.payments.application;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.user.CurrentUser;
import java.math.BigDecimal;
import java.util.UUID;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/** Recibe el cobro del cajero y deja constancia de su resultado cuando la transacción ya terminó */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final String UNIQUE_KEY = "uq_payment_idempotency_key";

    private final PaymentRecorder recorder;
    private final CurrentUser currentUser;

    PaymentService(PaymentRecorder recorder, CurrentUser currentUser) {
        this.recorder = recorder;
        this.currentUser = currentUser;
    }

    // Sin transacción: el resultado se registra en el log cuando ya está confirmado o revertido.
    public PaymentView register(long loanId, BigDecimal amount, UUID idempotencyKey) {
        long cashierId = currentUser.id();
        try {
            PaymentRecorder.Result result = record(loanId, amount, idempotencyKey, cashierId);
            log.info("Pago: result={} user={} loan={} payment={}", result.replayed() ? "REPLAYED" : "REGISTERED",
                    cashierId, loanId, result.payment().id());
            return result.payment();
        } catch (RuntimeException ex) {
            log.warn("Pago rechazado: result={} user={} loan={}",
                    ex instanceof ApiException api ? api.code() : "ERROR", cashierId, loanId);
            throw ex;
        }
    }

    private PaymentRecorder.Result record(long loanId, BigDecimal amount, UUID idempotencyKey, long cashierId) {
        try {
            return recorder.record(loanId, amount.setScale(Amounts.SCALE), idempotencyKey.toString(), cashierId);
        } catch (DataIntegrityViolationException ex) {
            // El bloqueo del préstamo no evita que otro préstamo use la misma clave a la vez.
            if (ex.getCause() instanceof ConstraintViolationException cause
                    && UNIQUE_KEY.equalsIgnoreCase(cause.getConstraintName())) {
                throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
            }
            throw ex;
        }
    }
}
