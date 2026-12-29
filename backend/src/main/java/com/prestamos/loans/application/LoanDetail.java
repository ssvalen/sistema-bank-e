package com.prestamos.loans.application;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.util.List;

/** Préstamo con su cronograma completo de cuotas */
public record LoanDetail(@JsonUnwrapped LoanSummary summary, List<InstallmentView> schedule) {}
