package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.Amounts;
import com.prestamos.payments.domain.Prepayment;
import com.prestamos.payments.domain.Settlement;
import com.prestamos.payments.persistence.PaymentRepository;
import com.prestamos.payments.persistence.ReversalRepository;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Consulta el historial de pagos y previsualiza un cobro, un abono o una liquidación sin guardar nada */
@Service
@RetryOnDeadlock
@Transactional(readOnly = true)
public class PaymentQueries {

    private final LoanPayments loans;
    private final PaymentRepository payments;
    private final ReversalRepository reversals;
    private final PaymentPlanner planner;
    private final PaymentViews views;
    private final Clock clock;

    PaymentQueries(LoanPayments loans, PaymentRepository payments, ReversalRepository reversals,
            PaymentPlanner planner, PaymentViews views, Clock clock) {
        this.loans = loans;
        this.payments = payments;
        this.reversals = reversals;
        this.planner = planner;
        this.views = views;
        this.clock = clock;
    }

    public List<PaymentView> findByLoan(long loanId) {
        PayableLoan loan = loans.find(loanId);
        return views.of(payments.findAllByLoan(loanId), reversals.findAllByLoan(loanId), loan);
    }

    public PaymentPreview preview(long loanId, BigDecimal amount) {
        PaymentPlan plan = planner.plan(loans.find(loanId), amount, LocalDate.now(clock));
        return new PaymentPreview(amount.setScale(Amounts.SCALE), plan.maxPayable(), plan.allocations(),
                AllocationTotals.of(plan.allocations()), plan.principalBalanceAfter());
    }

    public PrepaymentPreview previewPrepayment(long loanId, BigDecimal amount) {
        PayableLoan loan = loans.find(loanId);
        Prepayment prepayment = planner.prepay(loan, amount, LocalDate.now(clock));
        ScheduleSituation before = ScheduleSituation.of(loan.installments());
        ScheduleSituation after = ScheduleSituation.of(prepayment.installmentsAfter());
        return new PrepaymentPreview(prepayment.amount(), before, after,
                before.pendingInterest().subtract(after.pendingInterest()));
    }

    public SettlementQuote quoteSettlement(long loanId) {
        LocalDate today = LocalDate.now(clock);
        Settlement settlement = planner.settle(loans.find(loanId), today);
        return new SettlementQuote(settlement.amount(), today, settlement.allocations(),
                AllocationTotals.of(settlement.allocations()), settlement.interestWaived());
    }
}
