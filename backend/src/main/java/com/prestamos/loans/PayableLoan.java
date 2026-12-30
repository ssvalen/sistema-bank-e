package com.prestamos.loans;

import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Estado de un préstamo para cobrarlo, con el número de cada cuota vigente según su id en installmentNumbers */
public record PayableLoan(long id, boolean active, BigDecimal annualRate, List<InstallmentState> installments,
                          Map<Long, Integer> installmentNumbers) {}
