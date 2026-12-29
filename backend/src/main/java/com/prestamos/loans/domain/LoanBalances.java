package com.prestamos.loans.domain;

import java.math.BigDecimal;

public record LoanBalances(BigDecimal principalBalance, BigDecimal overdueAmount,
                           BigDecimal dueToday, BigDecimal totalScheduledPending,
                           BigDecimal maxPayable, Integer nextInstallmentNumber,
                           boolean overdue) {}
