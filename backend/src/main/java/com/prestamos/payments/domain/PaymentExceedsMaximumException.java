package com.prestamos.payments.domain;

import java.math.BigDecimal;

/** Rechaza un pago mayor que el máximo aceptado e informa cuál es ese máximo */
public class PaymentExceedsMaximumException extends RuntimeException {

    private final BigDecimal maximum;

    public PaymentExceedsMaximumException(BigDecimal maximum) {
        super("El pago supera el máximo aceptado");
        this.maximum = maximum;
    }

    public BigDecimal maximum() {
        return maximum;
    }
}
