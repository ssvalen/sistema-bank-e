package com.prestamos.payments.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.Amounts;
import com.prestamos.payments.persistence.PaymentRepository;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Consulta el historial de pagos y previsualiza un cobro sin guardar nada */
@Service
@RetryOnDeadlock
@Transactional(readOnly = true)
public class PaymentQueries {

    private final LoanPayments loans;
    private final PaymentRepository payments;
    private final PaymentPlanner planner;
    private final PaymentViews views;
    private final Clock clock;

    PaymentQueries(LoanPayments loans, PaymentRepository payments, PaymentPlanner planner, PaymentViews views,
            Clock clock) {
        this.loans = loans;
        this.payments = payments;
        this.planner = planner;
        this.views = views;
        this.clock = clock;
    }

    public List<PaymentView> findByLoan(long loanId) {
        PayableLoan loan = loans.find(loanId);
        return views.of(payments.findAllByLoan(loanId), loan);
    }

    public PaymentPreview preview(long loanId, BigDecimal amount) {
        PaymentPlan plan = planner.plan(loans.find(loanId), amount, LocalDate.now(clock));
        return new PaymentPreview(amount.setScale(Amounts.SCALE), plan.maxPayable(), plan.allocations(),
                AllocationTotals.of(plan.allocations()), plan.principalBalanceAfter());
    }
}
