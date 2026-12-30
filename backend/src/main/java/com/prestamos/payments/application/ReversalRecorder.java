package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.payments.domain.InstallmentLedger;
import com.prestamos.payments.persistence.IdempotencyLock;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.payments.persistence.PaymentKind;
import com.prestamos.payments.persistence.PaymentRepository;
import com.prestamos.payments.persistence.PaymentReversal;
import com.prestamos.payments.persistence.ReversalRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Revierte el último pago vigente y devuelve las cuotas y el préstamo a su estado anterior */
@Component
class ReversalRecorder {

    private final IdempotencyLock keys;
    private final LoanPayments loans;
    private final PaymentRepository payments;
    private final ReversalRepository reversals;
    private final PaymentPlanner planner;
    private final PaymentViews views;
    private final Clock clock;

    ReversalRecorder(IdempotencyLock keys, LoanPayments loans, PaymentRepository payments,
            ReversalRepository reversals, PaymentPlanner planner, PaymentViews views, Clock clock) {
        this.keys = keys;
        this.loans = loans;
        this.payments = payments;
        this.reversals = reversals;
        this.planner = planner;
        this.views = views;
        this.clock = clock;
    }

    @RetryOnDeadlock
    @Transactional
    public PaymentOutcome reverse(long loanId, long paymentId, String reason, String idempotencyKey, long userId) {
        keys.acquire(idempotencyKey);
        PayableLoan loan = loans.lockWithClient(loanId);
        String hash = RequestHash.reversal(loanId, paymentId, reason);
        Optional<PaymentReversal> original = reversals.findByIdempotencyKey(idempotencyKey);
        if (original.isEmpty() ? payments.existsByIdempotencyKey(idempotencyKey)
                : !original.get().requestHash().equals(hash)) {
            throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        }
        Payment payment = payments.findByIdAndLoanId(paymentId, loanId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (original.isPresent()) {
            return new PaymentOutcome(views.of(payment, original.get(), loan), true);
        }
        if (reversals.existsByPaymentId(paymentId)) {
            throw new ApiException(ErrorCode.PAYMENT_ALREADY_REVERSED);
        }
        if (!payments.findLastInForce(loanId).equals(Optional.of(paymentId))) {
            throw new ApiException(ErrorCode.NOT_LAST_PAYMENT);
        }

        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        List<InstallmentState> after = restore(payment, loan);
        PaymentReversal reversal = reversals.save(new PaymentReversal(paymentId, reason, idempotencyKey, hash,
                planner.principalBalance(after, LocalDate.ofInstant(now, clock.getZone())), now, userId));
        return new PaymentOutcome(views.of(payment, reversal, loan), false);
    }

    // Solo un abono cambió el cronograma: los demás pagos se descuentan de las mismas cuotas.
    private List<InstallmentState> restore(Payment payment, PayableLoan loan) {
        if (payment.kind() == PaymentKind.PRINCIPAL) {
            long later = payments.countLater(loan.id(), PaymentKind.PRINCIPAL, payment.paidAt(), payment.id());
            return loans.revertPrepayment(loan.id(), payment.amount(), Math.toIntExact(later));
        }
        List<InstallmentState> after =
                InstallmentLedger.revert(loan.installments(), views.of(payment, null, loan).allocations());
        loans.update(loan.id(), after);
        return after;
    }
}
