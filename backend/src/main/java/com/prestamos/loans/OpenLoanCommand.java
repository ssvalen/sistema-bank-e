package com.prestamos.loans;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Condiciones aprobadas con las que se abre un préstamo */
public record OpenLoanCommand(long applicationId, BigDecimal principal, BigDecimal annualRate,
                              int termMonths, LocalDate disbursementDate) {}
