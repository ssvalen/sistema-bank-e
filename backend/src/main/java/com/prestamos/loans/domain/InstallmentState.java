package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Cuota con lo programado, lo pagado y el interés condonado, que no cuenta como pagado ni como pendiente */
public record InstallmentState(int number, LocalDate dueDate,
                               BigDecimal principalDue, BigDecimal interestDue,
                               BigDecimal principalPaid, BigDecimal interestPaid,
                               BigDecimal interestWaived) {

    public InstallmentState(int number, LocalDate dueDate, BigDecimal principalDue, BigDecimal interestDue,
            BigDecimal principalPaid, BigDecimal interestPaid) {
        this(number, dueDate, principalDue, interestDue, principalPaid, interestPaid, Amounts.ZERO);
    }

    public static InstallmentState unpaid(InstallmentPlan plan) {
        return new InstallmentState(plan.number(), plan.dueDate(), plan.principalDue(), plan.interestDue(),
                Amounts.ZERO, Amounts.ZERO);
    }
}
