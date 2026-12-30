package com.prestamos.payments.application;

import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Importe que liquida un préstamo en una fecha, para mostrarlo antes de confirmar */
public record SettlementQuote(BigDecimal amount, LocalDate date, List<Allocation> allocations,
                              AllocationTotals allocationTotals, BigDecimal interestWaived) {}
