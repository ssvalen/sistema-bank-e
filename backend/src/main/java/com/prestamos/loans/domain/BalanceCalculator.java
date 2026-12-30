package com.prestamos.loans.domain;

import java.time.LocalDate;
import java.util.List;

/** Calcula los saldos de un préstamo a una fecha a partir de sus cuotas */
public interface BalanceCalculator {

    LoanBalances calculate(List<InstallmentState> installments, LocalDate today);
}
