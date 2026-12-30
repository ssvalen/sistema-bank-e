package com.prestamos.loans;

import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Estado de un préstamo para cobrarlo, donde installmentNumbers relaciona el id de cada cuota vigente con su número */
public record PayableLoan(long id, boolean active, BigDecimal annualRate, List<InstallmentState> installments,
                          Map<Long, Integer> installmentNumbers) {}
