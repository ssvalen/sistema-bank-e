package com.prestamos.loans.application;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.util.List;

public record LoanDetail(@JsonUnwrapped LoanSummary summary, List<InstallmentView> schedule) {}
