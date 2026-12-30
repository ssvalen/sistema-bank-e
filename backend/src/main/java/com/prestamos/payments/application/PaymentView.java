package com.prestamos.payments.application;

import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Recibo de un pago, cuyo id es también el número de recibo */
public record PaymentView(long id, long loanId, BigDecimal amount, Instant paidAt, String receivedBy,
                          List<Allocation> allocations, AllocationTotals allocationTotals,
                          BigDecimal principalBalanceAfter) {}
