package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Calcula el cronograma de cuotas a partir de las condiciones del préstamo */
public interface AmortizationCalculator {

    List<InstallmentPlan> schedule(BigDecimal principal, BigDecimal annualRate,
                                   int termMonths, LocalDate disbursementDate);
}
