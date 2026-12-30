package com.prestamos.payments.domain;

import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.util.List;

/** Abono a capital con las cuotas que sustituyen a las posteriores y el cronograma resultante */
public record Prepayment(BigDecimal amount, List<InstallmentPlan> replacement,
                         List<InstallmentState> installmentsAfter) {}
