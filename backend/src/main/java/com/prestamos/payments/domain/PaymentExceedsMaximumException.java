package com.prestamos.payments.domain;

import java.math.BigDecimal;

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
