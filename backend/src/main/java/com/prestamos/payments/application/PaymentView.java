package com.prestamos.payments.application;

import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.persistence.PaymentKind;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Recibo de un pago, cuyo id es también su número, con interestWaived y reversal nulos si no aplican */
public record PaymentView(long id, long loanId, PaymentKind kind, BigDecimal amount, Instant paidAt,
                          String receivedBy, List<Allocation> allocations, AllocationTotals allocationTotals,
                          BigDecimal interestWaived, BigDecimal principalBalanceAfter, ReversalView reversal) {}
