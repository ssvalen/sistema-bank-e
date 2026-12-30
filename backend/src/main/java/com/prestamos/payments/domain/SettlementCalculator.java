package com.prestamos.payments.domain;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PaymentWindow;
import com.prestamos.loans.domain.PendingInstallment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/** Calcula la liquidación, que cobra lo vencido, la cuota en curso y el capital posterior sin su interés */
public final class SettlementCalculator {

    /** Vacío si no hay capital en cuotas posteriores a la cuota en curso. */
    public Optional<Settlement> calculate(List<InstallmentState> installments, LocalDate today) {
        PaymentWindow window = PaymentWindow.of(installments, today);
        List<PendingInstallment> later = window.later();
        if (later.isEmpty()) {
            return Optional.empty();
        }
        List<Allocation> allocations = new ArrayList<>();
        window.payable().forEach(i -> allocations.add(new Allocation(i.number(), i.interest(), i.principal())));
        later.forEach(i -> allocations.add(new Allocation(i.number(), Amounts.ZERO, i.principal())));
        BigDecimal amount = window.maximum().add(later.stream().map(PendingInstallment::principal)
                .reduce(Amounts.ZERO, BigDecimal::add));
        return Optional.of(new Settlement(amount, List.copyOf(allocations), interest(later),
                waive(InstallmentLedger.apply(installments, allocations), later)));
    }

    /**
     * Interés que condonó una liquidación hecha en esa fecha, aunque después se revirtiera. Las cuotas
     * posteriores a la cuota en curso no se adelantan, así que se condona todo su interés programado.
     */
    public BigDecimal interestWaived(List<InstallmentState> installments, LocalDate date) {
        return interest(PaymentWindow.of(installments.stream()
                .map(i -> new InstallmentState(i.number(), i.dueDate(), i.principalDue(), i.interestDue(),
                        Amounts.ZERO, Amounts.ZERO))
                .toList(), date).later());
    }

    private static List<InstallmentState> waive(List<InstallmentState> installments, List<PendingInstallment> later) {
        Map<Integer, BigDecimal> waived = later.stream()
                .collect(Collectors.toMap(PendingInstallment::number, PendingInstallment::interest));
        return installments.stream()
                .map(i -> new InstallmentState(i.number(), i.dueDate(), i.principalDue(), i.interestDue(),
                        i.principalPaid(), i.interestPaid(),
                        i.interestWaived().add(waived.getOrDefault(i.number(), Amounts.ZERO))))
                .toList();
    }

    private static BigDecimal interest(List<PendingInstallment> installments) {
        return installments.stream().map(PendingInstallment::interest).reduce(Amounts.ZERO, BigDecimal::add);
    }
}
