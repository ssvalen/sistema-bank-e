package com.prestamos.payments.application;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.user.CurrentUser;
import java.math.BigDecimal;
import java.util.UUID;
import java.util.function.LongFunction;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/** Recibe cobros, abonos, liquidaciones y reversos y deja constancia de su resultado al terminar la transacción */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    // Las restricciones únicas de la clave en payment y payment_reversal.
    private static final String UNIQUE_KEY_SUFFIX = "_idempotency_key";

    private final PaymentRecorder recorder;
    private final ReversalRecorder reversals;
    private final CurrentUser currentUser;

    PaymentService(PaymentRecorder recorder, ReversalRecorder reversals, CurrentUser currentUser) {
        this.recorder = recorder;
        this.reversals = reversals;
        this.currentUser = currentUser;
    }

    public PaymentView register(long loanId, BigDecimal amount, UUID idempotencyKey) {
        return run("Pago", "loan=" + loanId, userId -> recorder.record(
                loanId, amount.setScale(Amounts.SCALE), idempotencyKey.toString(), userId));
    }

    public PaymentView prepay(long loanId, BigDecimal amount, UUID idempotencyKey) {
        return run("Abono", "loan=" + loanId, userId -> recorder.prepay(
                loanId, amount.setScale(Amounts.SCALE), idempotencyKey.toString(), userId));
    }

    public PaymentView settle(long loanId, BigDecimal confirmed, UUID idempotencyKey) {
        return run("Liquidación", "loan=" + loanId, userId -> recorder.settle(
                loanId, confirmed.setScale(Amounts.SCALE), idempotencyKey.toString(), userId));
    }

    public PaymentView reverse(long loanId, long paymentId, String reason, UUID idempotencyKey) {
        return run("Reverso", "loan=" + loanId + " target=" + paymentId, userId -> reversals.reverse(
                loanId, paymentId, reason, idempotencyKey.toString(), userId));
    }

    // Sin transacción, para registrar el resultado en el log cuando ya está confirmado o revertido.
    private PaymentView run(String event, String resource, LongFunction<PaymentOutcome> operation) {
        long userId = currentUser.id();
        try {
            PaymentOutcome outcome = translatingRepeatedKey(operation, userId);
            log.info("{}: result={} user={} {} payment={}", event, outcome.replayed() ? "REPLAYED" : "REGISTERED",
                    userId, resource, outcome.payment().id());
            return outcome.payment();
        } catch (RuntimeException ex) {
            log.warn("{}: result={} user={} {}", event,
                    ex instanceof ApiException api ? api.code() : "ERROR", userId, resource);
            throw ex;
        }
    }

    private static PaymentOutcome translatingRepeatedKey(LongFunction<PaymentOutcome> operation, long userId) {
        try {
            return operation.apply(userId);
        } catch (DataIntegrityViolationException ex) {
            // Respaldo del bloqueo de la clave, que ya impide usarla dos veces a la vez.
            if (ex.getCause() instanceof ConstraintViolationException cause && cause.getConstraintName() != null
                    && cause.getConstraintName().endsWith(UNIQUE_KEY_SUFFIX)) {
                throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
            }
            throw ex;
        }
    }
}
