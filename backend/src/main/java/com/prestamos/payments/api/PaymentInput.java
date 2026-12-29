package com.prestamos.payments.api;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** Monto validado que el cajero quiere cobrar o previsualizar */
// DecimalMax cubre los exponentes con los que Digits se desborda, como 1E+2147483647.
record PaymentInput(
        @NotNull(message = "Es obligatorio")
        @DecimalMin(value = "0.01", message = "Debe ser al menos 0.01")
        @DecimalMax(value = "99999999999999999.99", message = "Es demasiado grande")
        @Digits(integer = 17, fraction = 2, message = "Admite hasta 17 enteros y 2 decimales")
        BigDecimal amount) {}
