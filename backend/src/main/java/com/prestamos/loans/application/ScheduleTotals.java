package com.prestamos.loans.application;

import com.prestamos.loans.domain.Amounts;
import java.math.BigDecimal;
import java.util.List;
import java.util.function.Function;

/** Suma exacta de las cuotas de un cronograma */
public record ScheduleTotals(BigDecimal principalDue, BigDecimal interestDue, BigDecimal totalDue,
                             BigDecimal principalPaid, BigDecimal interestPaid, BigDecimal interestWaived,
                             BigDecimal pendingAmount) {

    static ScheduleTotals of(List<InstallmentView> schedule) {
        return new ScheduleTotals(sum(schedule, InstallmentView::principalDue),
                sum(schedule, InstallmentView::interestDue), sum(schedule, InstallmentView::totalDue),
                sum(schedule, InstallmentView::principalPaid), sum(schedule, InstallmentView::interestPaid),
                sum(schedule, InstallmentView::interestWaived), sum(schedule, InstallmentView::pendingAmount));
    }

    private static BigDecimal sum(List<InstallmentView> schedule, Function<InstallmentView, BigDecimal> amount) {
        return schedule.stream().map(amount).reduce(Amounts.ZERO, BigDecimal::add);
    }
}
