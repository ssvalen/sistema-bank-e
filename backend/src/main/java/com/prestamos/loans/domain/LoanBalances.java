package com.prestamos.loans.domain;

import java.math.BigDecimal;

/** Saldos de un préstamo a una fecha, donde el saldo pendiente solo incluye capital */
public record LoanBalances(BigDecimal principalBalance, BigDecimal overdueAmount,
                           BigDecimal dueToday, BigDecimal totalScheduledPending,
                           BigDecimal maxPayable, Integer nextInstallmentNumber,
                           boolean overdue) {}
