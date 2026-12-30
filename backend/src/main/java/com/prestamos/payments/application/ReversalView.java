package com.prestamos.payments.application;

import java.math.BigDecimal;
import java.time.Instant;

/** Reverso de un pago con quién lo hizo, su motivo y el saldo que dejó */
public record ReversalView(long id, Instant reversedAt, String reversedBy, String reason,
                           BigDecimal principalBalanceAfter) {}
