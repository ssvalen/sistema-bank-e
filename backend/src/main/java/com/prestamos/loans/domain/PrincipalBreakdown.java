package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.util.List;

/** Comprueba que el capital aprobado sea el de las cuotas vigentes más lo abonado */
public final class PrincipalBreakdown {

    private PrincipalBreakdown() {}

    public static void requireConsistent(BigDecimal principal, BigDecimal prepaid,
            List<InstallmentState> installments) {
        BigDecimal scheduled = installments.stream().map(InstallmentState::principalDue)
                .reduce(Amounts.ZERO, BigDecimal::add);
        if (prepaid.signum() < 0 || principal.compareTo(scheduled.add(prepaid)) != 0) {
            throw new IllegalStateException("Las cuotas vigentes y los abonos no suman el capital aprobado");
        }
    }
}
