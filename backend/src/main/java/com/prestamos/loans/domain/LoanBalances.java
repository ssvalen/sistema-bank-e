package com.prestamos.loans.domain;

import java.math.BigDecimal;

/** Saldos de un préstamo a una fecha, con un saldo pendiente que solo incluye capital */
public record LoanBalances(BigDecimal principalBalance, BigDecimal overdueAmount,
                           BigDecimal dueToday, BigDecimal totalScheduledPending,
                           BigDecimal maxPayable, Integer nextInstallmentNumber,
                           boolean overdue) {}
