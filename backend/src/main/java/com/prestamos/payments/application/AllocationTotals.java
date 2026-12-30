package com.prestamos.payments.application;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.payments.domain.Allocation;
import java.math.BigDecimal;
import java.util.List;

/** Suma exacta del interés y del capital que cubre un pago */
public record AllocationTotals(BigDecimal interest, BigDecimal principal) {

    static AllocationTotals of(List<Allocation> allocations) {
        return new AllocationTotals(
                allocations.stream().map(Allocation::interest).reduce(Amounts.ZERO, BigDecimal::add),
                allocations.stream().map(Allocation::principal).reduce(Amounts.ZERO, BigDecimal::add));
    }
}
