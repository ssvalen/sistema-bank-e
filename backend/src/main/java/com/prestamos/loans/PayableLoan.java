package com.prestamos.loans;

import com.prestamos.loans.domain.InstallmentState;
import java.util.List;
import java.util.Map;

/** Estado de un préstamo para cobrarlo, donde installmentNumbers relaciona el id de cada cuota con su número */
public record PayableLoan(long id, boolean active, List<InstallmentState> installments,
                          Map<Long, Integer> installmentNumbers) {}
