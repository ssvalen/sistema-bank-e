package com.prestamos.payments.domain;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.MonthlyInterest;
import com.prestamos.loans.domain.PaymentWindow;
import com.prestamos.loans.domain.PendingInstallment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Recalcula las cuotas posteriores tras un abono, con la misma cuota mensual y menos plazo */
public final class PrepaymentCalculator {

    public Prepayment calculate(List<InstallmentState> installments, BigDecimal annualRate, BigDecimal amount,
            LocalDate today) {
        Amounts.requirePositive(amount);
        PaymentWindow window = PaymentWindow.of(installments, today);
        List<PendingInstallment> later = window.later();
        // Con la cuota en curso pagada y sin atraso no queda nada por cobrar hoy.
        if (window.maximum().signum() > 0 || later.isEmpty()) {
            throw new PrepaymentNotAllowedException();
        }
        BigDecimal balance = later.stream().map(PendingInstallment::principal).reduce(Amounts.ZERO, BigDecimal::add);
        if (amount.compareTo(balance) >= 0) {
            throw new PrepaymentExceedsBalanceException(balance);
        }
        List<InstallmentPlan> replacement =
                shorten(later, balance.subtract(amount), annualRate, monthlyPayment(installments));
        Set<Integer> replaced = later.stream().map(PendingInstallment::number)
                .collect(Collectors.toCollection(HashSet::new));
        List<InstallmentState> after = Stream.concat(
                installments.stream().filter(i -> !replaced.contains(i.number())),
                replacement.stream().map(InstallmentState::unpaid)).toList();
        return new Prepayment(amount.setScale(Amounts.SCALE), replacement, after);
    }

    /**
     * El interés nunca alcanza la cuota porque en cada número el saldo nuevo no supera al anterior y el cronograma
     * anterior ya pagaba capital en todas sus cuotas. Por eso tampoco hacen falta más cuotas que antes.
     */
    private static List<InstallmentPlan> shorten(List<PendingInstallment> later, BigDecimal newBalance,
            BigDecimal annualRate, BigDecimal monthlyPayment) {
        List<InstallmentPlan> plan = new ArrayList<>();
        BigDecimal balance = newBalance;
        for (int i = 0; balance.signum() > 0; i++) {
            BigDecimal interest = MonthlyInterest.of(balance, annualRate);
            boolean last = i == later.size() - 1;
            BigDecimal principal = last ? balance : monthlyPayment.subtract(interest).min(balance);
            if (principal.signum() <= 0) {
                throw new IllegalStateException("La cuota mensual no cubre el interés del nuevo saldo");
            }
            plan.add(new InstallmentPlan(later.get(i).number(), later.get(i).dueDate(), principal, interest));
            balance = balance.subtract(principal);
        }
        return List.copyOf(plan);
    }

    // La primera cuota nunca se recalcula, porque para abonar debe haberse pagado.
    private static BigDecimal monthlyPayment(List<InstallmentState> installments) {
        InstallmentState first = installments.stream()
                .min(Comparator.comparing(InstallmentState::number)).orElseThrow();
        return first.principalDue().add(first.interestDue());
    }
}
