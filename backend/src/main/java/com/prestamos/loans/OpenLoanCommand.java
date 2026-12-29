package com.prestamos.loans;

import java.math.BigDecimal;
import java.time.LocalDate;

public record OpenLoanCommand(long applicationId, BigDecimal principal, BigDecimal annualRate,
                              int termMonths, LocalDate disbursementDate) {}
