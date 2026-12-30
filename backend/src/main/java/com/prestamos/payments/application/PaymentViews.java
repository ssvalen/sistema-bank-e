package com.prestamos.payments.application;

import com.prestamos.loans.PayableLoan;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.persistence.Payment;
import com.prestamos.shared.user.UserDirectory;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Arma los recibos con el nombre del cajero y el número de cada cuota cubierta */
@Component
class PaymentViews {

    private final UserDirectory users;

    PaymentViews(UserDirectory users) {
        this.users = users;
    }

    PaymentView of(Payment payment, PayableLoan loan) {
        return view(payment, loan, users.displayName(payment.receivedBy()));
    }

    List<PaymentView> of(List<Payment> payments, PayableLoan loan) {
        Map<Long, String> cashiers = new HashMap<>();
        return payments.stream()
                .map(p -> view(p, loan, cashiers.computeIfAbsent(p.receivedBy(), users::displayName)))
                .toList();
    }

    private static PaymentView view(Payment payment, PayableLoan loan, String cashier) {
        List<Allocation> allocations = payment.allocations().stream()
                .map(a -> new Allocation(loan.installmentNumbers().get(a.installmentId()), a.interest(), a.principal()))
                .sorted(Comparator.comparing(Allocation::installmentNumber))
                .toList();
        return new PaymentView(payment.id(), payment.loanId(), payment.amount(), payment.paidAt(), cashier,
                allocations, AllocationTotals.of(allocations), payment.principalBalanceAfter());
    }
}
