package com.prestamos.payments.application;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PendingInstallment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

/** Lo que falta por pagar de un cronograma, con su saldo, sus cuotas, su última fecha y su interés */
public record ScheduleSituation(BigDecimal principalBalance, int remainingInstallments, LocalDate lastDueDate,
                                BigDecimal pendingInterest) {

    static ScheduleSituation of(List<InstallmentState> installments) {
        List<PendingInstallment> pending = installments.stream().map(PendingInstallment::from)
                .filter(i -> !i.isPaid()).toList();
        return new ScheduleSituation(
                pending.stream().map(PendingInstallment::principal).reduce(Amounts.ZERO, BigDecimal::add),
                pending.size(),
                pending.stream().map(PendingInstallment::dueDate).max(Comparator.naturalOrder()).orElseThrow(),
                pending.stream().map(PendingInstallment::interest).reduce(Amounts.ZERO, BigDecimal::add));
    }
}
