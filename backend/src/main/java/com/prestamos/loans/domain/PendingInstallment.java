package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Parte de una cuota que falta por pagar, separada en capital e interés */
public record PendingInstallment(int number, LocalDate dueDate, BigDecimal principal, BigDecimal interest) {

    public static PendingInstallment from(InstallmentState state) {
        return new PendingInstallment(state.number(), state.dueDate(),
                pending(state.principalDue(), state.principalPaid()),
                pending(state.interestDue(), state.interestPaid()));
    }

    public BigDecimal total() {
        return principal.add(interest);
    }

    public boolean isPaid() {
        return total().signum() == 0;
    }

    private static BigDecimal pending(BigDecimal due, BigDecimal paid) {
        if (paid.signum() < 0 || paid.compareTo(due) > 0) {
            throw new IllegalArgumentException("Lo pagado de una cuota debe estar entre cero y lo programado");
        }
        return due.subtract(paid).setScale(Amounts.SCALE);
    }
}
