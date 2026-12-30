package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Situación de una cuota, con lo programado y lo pagado de capital e interés */
public record InstallmentState(int number, LocalDate dueDate,
                               BigDecimal principalDue, BigDecimal interestDue,
                               BigDecimal principalPaid, BigDecimal interestPaid) {}
