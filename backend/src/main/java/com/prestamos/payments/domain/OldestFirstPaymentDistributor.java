package com.prestamos.payments.domain;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PaymentWindow;
import com.prestamos.loans.domain.PendingInstallment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Reparte el pago desde la cuota más antigua, primero al interés y después al capital */
public final class OldestFirstPaymentDistributor implements PaymentDistributor {

    @Override
    public List<Allocation> distribute(List<InstallmentState> installments, BigDecimal amount, LocalDate today) {
        Amounts.requirePositive(amount);
        PaymentWindow window = PaymentWindow.of(installments, today);
        BigDecimal maximum = window.maximum();
        if (amount.compareTo(maximum) > 0) {
            throw new PaymentExceedsMaximumException(maximum);
        }

        BigDecimal remaining = amount.setScale(Amounts.SCALE);
        List<Allocation> allocations = new ArrayList<>();
        for (PendingInstallment installment : window.payable()) {
            if (remaining.signum() == 0) {
                break;
            }
            BigDecimal interest = remaining.min(installment.interest());
            BigDecimal principal = remaining.subtract(interest).min(installment.principal());
            allocations.add(new Allocation(installment.number(), interest, principal));
            remaining = remaining.subtract(interest).subtract(principal);
        }
        return List.copyOf(allocations);
    }
}
