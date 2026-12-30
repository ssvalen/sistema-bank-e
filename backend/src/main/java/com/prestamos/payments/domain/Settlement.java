package com.prestamos.payments.domain;

import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.util.List;

/** Importe único que liquida un préstamo, con su distribución, el interés condonado y las cuotas resultantes */
public record Settlement(BigDecimal amount, List<Allocation> allocations, BigDecimal interestWaived,
                         List<InstallmentState> installmentsAfter) {}
