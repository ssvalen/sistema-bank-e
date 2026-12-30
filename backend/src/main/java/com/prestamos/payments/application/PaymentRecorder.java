package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.domain.Prepayment;
import com.prestamos.payments.domain.Settlement;
import com.prestamos.payments.persistence.IdempotencyLock;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.payments.persistence.PaymentKind;
import com.prestamos.payments.persistence.PaymentRepository;
import com.prestamos.payments.persistence.PaymentReversal;
import com.prestamos.payments.persistence.ReversalRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Cobra un pago, un abono o una liquidación con el préstamo bloqueado y devuelve el original si se repite la clave */
@Component
class PaymentRecorder {

    private final IdempotencyLock keys;
    private final LoanPayments loans;
    private final PaymentRepository payments;
    private final ReversalRepository reversals;
    private final PaymentPlanner planner;
    private final PaymentViews views;
    private final Clock clock;

    PaymentRecorder(IdempotencyLock keys, LoanPayments loans, PaymentRepository payments,
            ReversalRepository reversals, PaymentPlanner planner, PaymentViews views, Clock clock) {
        this.keys = keys;
        this.loans = loans;
        this.payments = payments;
        this.reversals = reversals;
        this.planner = planner;
        this.views = views;
        this.clock = clock;
    }

    /** El monto llega con dos decimales. */
    @RetryOnDeadlock
    @Transactional
    public PaymentOutcome record(long loanId, BigDecimal amount, String idempotencyKey, long cashierId) {
        keys.acquire(idempotencyKey);
        PayableLoan loan = loans.lock(loanId);
        String hash = RequestHash.payment(loanId, amount);
        Optional<PaymentOutcome> original = findOriginal(idempotencyKey, hash, loan);
        if (original.isPresent()) {
            return original.get();
        }
        Instant now = now();
        PaymentPlan plan = planner.plan(loan, amount, dateOf(now));
        return save(new Payment(loanId, PaymentKind.REGULAR, amount, cashierId, now, idempotencyKey, hash,
                plan.principalBalanceAfter(), Amounts.ZERO), plan.allocations(), plan.installmentsAfter(), loan);
    }

    /** El monto es el que confirmó el cajero, con dos decimales. */
    @RetryOnDeadlock
    @Transactional
    public PaymentOutcome settle(long loanId, BigDecimal confirmed, String idempotencyKey, long cashierId) {
        keys.acquire(idempotencyKey);
        PayableLoan loan = loans.lock(loanId);
        String hash = RequestHash.settlement(loanId, confirmed);
        Optional<PaymentOutcome> original = findOriginal(idempotencyKey, hash, loan);
        if (original.isPresent()) {
            return original.get();
        }
        Instant now = now();
        Settlement settlement = planner.settle(loan, confirmed, dateOf(now));
        return save(new Payment(loanId, PaymentKind.SETTLEMENT, settlement.amount(), cashierId, now, idempotencyKey,
                hash, planner.principalBalance(settlement.installmentsAfter(), dateOf(now)),
                settlement.interestWaived()),
                settlement.allocations(), settlement.installmentsAfter(), loan);
    }

    /** El monto llega con dos decimales. */
    @RetryOnDeadlock
    @Transactional
    public PaymentOutcome prepay(long loanId, BigDecimal amount, String idempotencyKey, long cashierId) {
        keys.acquire(idempotencyKey);
        PayableLoan loan = loans.lock(loanId);
        String hash = RequestHash.prepayment(loanId, amount);
        Optional<PaymentOutcome> original = findOriginal(idempotencyKey, hash, loan);
        if (original.isPresent()) {
            return original.get();
        }
        Instant now = now();
        Prepayment prepayment = planner.prepay(loan, amount, dateOf(now));
        Payment payment = payments.save(new Payment(loanId, PaymentKind.PRINCIPAL, amount, cashierId, now,
                idempotencyKey, hash, planner.principalBalance(prepayment.installmentsAfter(), dateOf(now)),
                Amounts.ZERO));
        loans.prepay(loanId, amount, prepayment.replacement());
        return new PaymentOutcome(views.of(payment, null, loan), false);
    }

    // Se busca antes de validar porque el reintento del último pago encuentra el préstamo ya pagado.
    private Optional<PaymentOutcome> findOriginal(String idempotencyKey, String hash, PayableLoan loan) {
        Optional<Payment> original = payments.findByIdempotencyKey(idempotencyKey);
        if (original.isEmpty() ? reversals.existsByIdempotencyKey(idempotencyKey)
                : !original.get().requestHash().equals(hash)) {
            throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        }
        return original.map(payment -> {
            PaymentReversal reversal = reversals.findByPaymentId(payment.id()).orElse(null);
            return new PaymentOutcome(views.of(payment, reversal, loan), true);
        });
    }

    private PaymentOutcome save(Payment payment, List<Allocation> allocations, List<InstallmentState> after,
            PayableLoan loan) {
        Map<Integer, Long> installmentIds = loan.installmentNumbers().entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getValue, Map.Entry::getKey));
        allocations.forEach(a ->
                payment.allocate(installmentIds.get(a.installmentNumber()), a.interest(), a.principal()));
        payments.save(payment);
        loans.update(loan.id(), after);
        return new PaymentOutcome(views.of(payment, null, loan), false);
    }

    // Con milisegundos, el valor guardado es igual al de la primera respuesta.
    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }

    private LocalDate dateOf(Instant instant) {
        return LocalDate.ofInstant(instant, clock.getZone());
    }
}
