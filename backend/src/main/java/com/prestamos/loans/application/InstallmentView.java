package com.prestamos.loans.application;

import com.prestamos.loans.InstallmentStatus;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PendingInstallment;
import com.prestamos.loans.persistence.Installment;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Cuota del cronograma con sus importes ya calculados para la interfaz */
public record InstallmentView(int number, LocalDate dueDate, BigDecimal principalDue, BigDecimal interestDue,
                              BigDecimal principalPaid, BigDecimal interestPaid, BigDecimal interestWaived,
                              BigDecimal totalDue, BigDecimal pendingAmount, InstallmentStatus status) {

    static InstallmentView of(Installment installment) {
        InstallmentState state = installment.state();
        return new InstallmentView(state.number(), state.dueDate(), state.principalDue(), state.interestDue(),
                state.principalPaid(), state.interestPaid(), state.interestWaived(), installment.totalDue(),
                PendingInstallment.from(state).total(), installment.status());
    }
}
