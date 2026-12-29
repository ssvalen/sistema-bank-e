package com.prestamos.loans.domain;

import java.math.BigDecimal;

/** Reglas comunes de los importes, positivos y con los decimales de la moneda */
public final class Amounts {

    public static final int SCALE = 2;
    public static final BigDecimal ZERO = BigDecimal.ZERO.setScale(SCALE);

    private Amounts() {}

    public static void requirePositive(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("El monto debe ser mayor que cero");
        }
        if (amount.stripTrailingZeros().scale() > SCALE) {
            throw new IllegalArgumentException("El monto admite como máximo dos decimales");
        }
    }
}
