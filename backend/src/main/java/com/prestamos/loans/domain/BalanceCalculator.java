package com.prestamos.loans.domain;

import java.time.LocalDate;
import java.util.List;

public interface BalanceCalculator {

    LoanBalances calculate(List<InstallmentState> installments, LocalDate today);
}
