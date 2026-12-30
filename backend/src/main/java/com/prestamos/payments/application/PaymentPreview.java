package com.prestamos.payments.application;

import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.util.List;

/** Distribución prevista de un pago, para mostrarla antes de confirmar */
public record PaymentPreview(BigDecimal amount, BigDecimal maxPayable, List<Allocation> allocations,
                             AllocationTotals allocationTotals, BigDecimal principalBalanceAfter) {}
