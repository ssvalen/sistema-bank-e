package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.payments.persistence.PaymentRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Registra el pago con el préstamo bloqueado, un reintento con la misma clave devuelve el pago original */
@Component
class PaymentRecorder {

    private final LoanPayments loans;
    private final PaymentRepository payments;
    private final PaymentPlanner planner;
    private final PaymentViews views;
    private final Clock clock;

    PaymentRecorder(LoanPayments loans, PaymentRepository payments, PaymentPlanner planner, PaymentViews views,
            Clock clock) {
        this.loans = loans;
        this.payments = payments;
        this.planner = planner;
        this.views = views;
        this.clock = clock;
    }

    record Result(PaymentView payment, boolean replayed) {}

    /** El monto llega con dos decimales. */
    @RetryOnDeadlock
    @Transactional
    public Result record(long loanId, BigDecimal amount, String idempotencyKey, long cashierId) {
        PayableLoan loan = loans.lock(loanId);
        String hash = hash(loanId, amount);
        // Antes de validar: el reintento del último pago encuentra el préstamo ya pagado.
        Optional<Payment> original = payments.findByIdempotencyKey(idempotencyKey);
        if (original.isPresent()) {
            if (!original.get().requestHash().equals(hash)) {
                throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
            }
            return new Result(views.of(original.get(), loan), true);
        }

        // Con milisegundos, el valor guardado es igual al de la primera respuesta.
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        PaymentPlan plan = planner.plan(loan, amount, LocalDate.ofInstant(now, clock.getZone()));
        Payment payment = new Payment(loanId, amount, cashierId, now, idempotencyKey, hash,
                plan.principalBalanceAfter());
        Map<Integer, Long> installmentIds = loan.installmentNumbers().entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getValue, Map.Entry::getKey));
        plan.allocations().forEach(a ->
                payment.allocate(installmentIds.get(a.installmentNumber()), a.interest(), a.principal()));
        payments.save(payment);
        loans.update(loanId, plan.installmentsAfter());
        return new Result(views.of(payment, loan), false);
    }

    private static String hash(long loanId, BigDecimal amount) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((loanId + "|" + amount.toPlainString()).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
