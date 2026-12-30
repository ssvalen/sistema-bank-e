package com.prestamos.payments.application;

import com.prestamos.loans.PayableLoan;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.domain.SettlementCalculator;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.payments.persistence.PaymentKind;
import com.prestamos.payments.persistence.PaymentReversal;
import com.prestamos.shared.user.UserDirectory;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.LongFunction;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Arma los recibos con los nombres de las personas, el número de cada cuota cubierta y su reverso */
@Component
class PaymentViews {

    private final UserDirectory users;
    private final SettlementCalculator settlements;
    private final Clock clock;

    PaymentViews(UserDirectory users, SettlementCalculator settlements, Clock clock) {
        this.users = users;
        this.settlements = settlements;
        this.clock = clock;
    }

    /** El reverso es nulo si el pago sigue vigente. */
    PaymentView of(Payment payment, PaymentReversal reversal, PayableLoan loan) {
        return view(payment, reversal, loan, users::displayName);
    }

    List<PaymentView> of(List<Payment> payments, List<PaymentReversal> reversals, PayableLoan loan) {
        Map<Long, PaymentReversal> byPayment = reversals.stream()
                .collect(Collectors.toMap(PaymentReversal::paymentId, Function.identity()));
        Map<Long, String> names = new HashMap<>();
        return payments.stream()
                .map(p -> view(p, byPayment.get(p.id()), loan, id -> names.computeIfAbsent(id, users::displayName)))
                .toList();
    }

    static List<Allocation> allocations(Payment payment, PayableLoan loan) {
        return payment.allocations().stream()
                .map(a -> new Allocation(loan.installmentNumbers().get(a.installmentId()), a.interest(), a.principal()))
                .sorted(Comparator.comparing(Allocation::installmentNumber))
                .toList();
    }

    private PaymentView view(Payment payment, PaymentReversal reversal, PayableLoan loan,
            LongFunction<String> names) {
        List<Allocation> allocations = allocations(payment, loan);
        return new PaymentView(payment.id(), payment.loanId(), payment.kind(), payment.amount(), payment.paidAt(),
                names.apply(payment.receivedBy()), allocations, AllocationTotals.of(allocations),
                interestWaived(payment, loan), payment.principalBalanceAfter(),
                reversal == null ? null : new ReversalView(reversal.id(), reversal.createdAt(),
                        names.apply(reversal.createdBy()), reversal.reason(), reversal.principalBalanceAfter()));
    }

    private BigDecimal interestWaived(Payment payment, PayableLoan loan) {
        return payment.kind() == PaymentKind.SETTLEMENT
                ? settlements.interestWaived(loan.installments(), LocalDate.ofInstant(payment.paidAt(), clock.getZone()))
                : null;
    }
}
