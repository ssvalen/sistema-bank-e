package com.prestamos.loans.application;

import com.prestamos.loans.LoanOpening;
import com.prestamos.loans.OpenLoanCommand;
import com.prestamos.loans.domain.AmortizationCalculator;
import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.loans.persistence.LoanRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.user.CurrentUser;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Abre el préstamo de una solicitud aprobada junto con su cronograma */
@Service
class LoanOpeningService implements LoanOpening {

    private final LoanRepository loans;
    private final AmortizationCalculator calculator;
    private final CurrentUser currentUser;
    private final Clock clock;

    LoanOpeningService(LoanRepository loans, AmortizationCalculator calculator, CurrentUser currentUser,
            Clock clock) {
        this.loans = loans;
        this.calculator = calculator;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public long open(OpenLoanCommand command) {
        return loans.save(new Loan(command, schedule(command), clock.instant(), currentUser.id())).id();
    }

    private List<InstallmentPlan> schedule(OpenLoanCommand command) {
        try {
            return calculator.schedule(command.principal(), command.annualRate(), command.termMonths(),
                    command.disbursementDate());
        } catch (IllegalArgumentException ex) {
            throw new ApiException(ErrorCode.OUT_OF_PRODUCT_LIMITS, ex.getMessage());
        }
    }
}
