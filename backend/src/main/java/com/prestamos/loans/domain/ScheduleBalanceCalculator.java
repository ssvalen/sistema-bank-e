package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Obtiene los saldos solo del cronograma y lo pagado, sin importes capturados a mano */
public final class ScheduleBalanceCalculator implements BalanceCalculator {

    @Override
    public LoanBalances calculate(List<InstallmentState> installments, LocalDate today) {
        PaymentWindow window = PaymentWindow.of(installments, today);
        List<PendingInstallment> all = window.installments();

        BigDecimal principalBalance = all.stream()
                .map(PendingInstallment::principal)
                .reduce(Amounts.ZERO, BigDecimal::add);
        BigDecimal overdueAmount = PaymentWindow.total(window.overdue());
        BigDecimal dueToday = overdueAmount.add(PaymentWindow.total(
                all.stream().filter(i -> i.dueDate().isEqual(today)).toList()));
        Integer nextInstallmentNumber = all.stream()
                .filter(i -> !i.dueDate().isBefore(today) && !i.isPaid())
                .map(PendingInstallment::number)
                .findFirst()
                .orElse(null);

        return new LoanBalances(principalBalance, overdueAmount, dueToday, PaymentWindow.total(all),
                window.maximum(), nextInstallmentNumber, overdueAmount.signum() > 0);
    }
}
