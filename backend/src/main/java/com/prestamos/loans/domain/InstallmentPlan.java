package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Cuota programada del cronograma, antes de recibir pagos */
public record InstallmentPlan(int number, LocalDate dueDate,
                              BigDecimal principalDue, BigDecimal interestDue) {}
