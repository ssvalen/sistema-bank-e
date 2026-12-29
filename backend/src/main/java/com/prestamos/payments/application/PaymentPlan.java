package com.prestamos.payments.application;

import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.util.List;

record PaymentPlan(BigDecimal maxPayable, List<Allocation> allocations, List<InstallmentState> installmentsAfter,
                   BigDecimal principalBalanceAfter) {}
