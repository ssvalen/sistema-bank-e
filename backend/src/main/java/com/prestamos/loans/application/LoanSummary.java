package com.prestamos.loans.application;

import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.LoanBalances;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.loans.persistence.LoanStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

/** paymentCondition falta si el préstamo está pagado; nextInstallment, si no queda ninguna. */
public record LoanSummary(long id, long clientId, BigDecimal principal, BigDecimal annualRate, int termMonths,
                          BigDecimal installmentAmount, LocalDate disbursementDate, LoanStatus status,
                          PaymentCondition paymentCondition, BigDecimal principalBalance, BigDecimal overdueAmount,
                          BigDecimal dueToday, BigDecimal totalScheduledPending, BigDecimal maxPayable,
                          InstallmentView nextInstallment) {

    static LoanSummary of(Loan loan, long clientId, LoanBalances balances) {
        InstallmentState first = loan.installments().get(0).state();
        return new LoanSummary(loan.id(), clientId, loan.principal(), loan.annualRate(), loan.termMonths(),
                first.principalDue().add(first.interestDue()), loan.disbursementDate(), loan.status(),
                condition(loan, balances), balances.principalBalance(), balances.overdueAmount(),
                balances.dueToday(), balances.totalScheduledPending(), balances.maxPayable(),
                loan.installments().stream()
                        .filter(i -> Integer.valueOf(i.number()).equals(balances.nextInstallmentNumber()))
                        .map(InstallmentView::of)
                        .findFirst()
                        .orElse(null));
    }

    private static PaymentCondition condition(Loan loan, LoanBalances balances) {
        if (loan.status() == LoanStatus.PAID_OFF) {
            return null;
        }
        return balances.overdue() ? PaymentCondition.OVERDUE : PaymentCondition.CURRENT;
    }
}
