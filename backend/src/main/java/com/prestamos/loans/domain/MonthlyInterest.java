package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Interés de un mes sobre el saldo, redondeado a la moneda */
public final class MonthlyInterest {

    static final BigDecimal MONTHS_PER_YEAR = BigDecimal.valueOf(12);

    private MonthlyInterest() {}

    public static BigDecimal of(BigDecimal balance, BigDecimal annualRate) {
        return balance.multiply(annualRate).divide(MONTHS_PER_YEAR, Amounts.SCALE, RoundingMode.HALF_UP);
    }
}
