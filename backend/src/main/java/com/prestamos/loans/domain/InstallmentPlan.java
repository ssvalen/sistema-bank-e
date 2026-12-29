package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InstallmentPlan(int number, LocalDate dueDate,
                              BigDecimal principalDue, BigDecimal interestDue) {}
