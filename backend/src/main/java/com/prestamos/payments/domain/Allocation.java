package com.prestamos.payments.domain;

import java.math.BigDecimal;

/** Parte de un pago aplicada a una cuota, separada en interés y capital */
public record Allocation(int installmentNumber, BigDecimal interest, BigDecimal principal) {}
