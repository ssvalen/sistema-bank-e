package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.payments.persistence.PaymentAllocation;
import com.prestamos.payments.persistence.PaymentKind;
import com.prestamos.payments.persistence.PaymentReversal;
import com.prestamos.shared.user.UserDirectory;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.LongFunction;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Arma los recibos con los nombres de las personas, el número de cada cuota cubierta y su reverso */
@Component
class PaymentViews {

    private final UserDirectory users;
    private final LoanPayments loans;

    PaymentViews(UserDirectory users, LoanPayments loans) {
        this.users = users;
        this.loans = loans;
    }

    /** El reverso es nulo si el pago sigue vigente. */
    PaymentView of(Payment payment, PaymentReversal reversal, PayableLoan loan) {
        return view(payment, reversal, numbers(List.of(payment), loan), users::displayName);
    }

    List<PaymentView> of(List<Payment> payments, List<PaymentReversal> reversals, PayableLoan loan) {
        Map<Long, PaymentReversal> byPayment = reversals.stream()
                .collect(Collectors.toMap(PaymentReversal::paymentId, Function.identity()));
        Map<Long, Integer> numbers = numbers(payments, loan);
        Map<Long, String> names = new HashMap<>();
        return payments.stream()
                .map(p -> view(p, byPayment.get(p.id()), numbers, id -> names.computeIfAbsent(id, users::displayName)))
                .toList();
    }

    // Un pago revertido pudo cubrir cuotas que un abono posterior sustituyó.
    private Map<Long, Integer> numbers(List<Payment> payments, PayableLoan loan) {
        Map<Long, Integer> numbers = new HashMap<>(loan.installmentNumbers());
        Set<Long> replaced = payments.stream().flatMap(p -> p.allocations().stream())
                .map(PaymentAllocation::installmentId).filter(id -> !numbers.containsKey(id))
                .collect(Collectors.toSet());
        if (!replaced.isEmpty()) {
            numbers.putAll(loans.installmentNumbers(replaced));
        }
        return numbers;
    }

    private static PaymentView view(Payment payment, PaymentReversal reversal, Map<Long, Integer> numbers,
            LongFunction<String> names) {
        List<Allocation> allocations = payment.allocations().stream()
                .map(a -> new Allocation(numbers.get(a.installmentId()), a.interest(), a.principal()))
                .sorted(Comparator.comparing(Allocation::installmentNumber))
                .toList();
        return new PaymentView(payment.id(), payment.loanId(), payment.kind(), payment.amount(), payment.paidAt(),
                names.apply(payment.receivedBy()), allocations, AllocationTotals.of(allocations),
                payment.kind() == PaymentKind.SETTLEMENT ? payment.interestWaived() : null,
                payment.principalBalanceAfter(),
                reversal == null ? null : new ReversalView(reversal.id(), reversal.createdAt(),
                        names.apply(reversal.createdBy()), reversal.reason(), reversal.principalBalanceAfter()));
    }
}
