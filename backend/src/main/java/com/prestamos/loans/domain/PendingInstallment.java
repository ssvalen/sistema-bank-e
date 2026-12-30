package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Parte de una cuota que falta por pagar, separada en capital e interés */
public record PendingInstallment(int number, LocalDate dueDate, BigDecimal principal, BigDecimal interest) {

    public static PendingInstallment from(InstallmentState state) {
        return new PendingInstallment(state.number(), state.dueDate(),
                pending(state.principalDue(), state.principalPaid(), Amounts.ZERO),
                pending(state.interestDue(), state.interestPaid(), state.interestWaived()));
    }

    public BigDecimal total() {
        return principal.add(interest);
    }

    public boolean isPaid() {
        return total().signum() == 0;
    }

    private static BigDecimal pending(BigDecimal due, BigDecimal paid, BigDecimal waived) {
        BigDecimal pending = due.subtract(paid).subtract(waived);
        if (paid.signum() < 0 || waived.signum() < 0 || pending.signum() < 0) {
            throw new IllegalArgumentException(
                    "Lo pagado y lo condonado de una cuota deben estar entre cero y lo programado");
        }
        return pending.setScale(Amounts.SCALE);
    }
}
