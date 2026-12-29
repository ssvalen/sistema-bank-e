package com.prestamos.payments.application;

import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.util.List;

public record PaymentPreview(BigDecimal amount, BigDecimal maxPayable, List<Allocation> allocations,
                             BigDecimal principalBalanceAfter) {}
