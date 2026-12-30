package com.prestamos.loans.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.loans.domain.BalanceCalculator;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.loans.persistence.LoanRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Consulta los préstamos de clientes activos con su saldo calculado a la fecha de hoy */
@Service
@RetryOnDeadlock
@Transactional(readOnly = true)
public class LoanQueries {

    private static final Comparator<Loan> NEWEST_FIRST =
            Comparator.comparing(Loan::disbursementDate).thenComparing(Loan::id).reversed();

    private final LoanRepository loans;
    private final ClientApplications applications;
    private final ActiveClients clients;
    private final BalanceCalculator balances;
    private final Clock clock;

    LoanQueries(LoanRepository loans, ClientApplications applications, ActiveClients clients,
            BalanceCalculator balances, Clock clock) {
        this.loans = loans;
        this.applications = applications;
        this.clients = clients;
        this.balances = balances;
        this.clock = clock;
    }

    public List<LoanSummary> findByClient(long clientId) {
        clients.require(clientId);
        return IdBatches.of(applications.findApplicationIds(clientId))
                .flatMap(batch -> loans.findAllWithInstallments(batch).stream())
                .sorted(NEWEST_FIRST)
                .map(loan -> summary(loan, clientId))
                .toList();
    }

    public LoanDetail find(long loanId) {
        Loan loan = loans.findWithInstallments(loanId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        LoanSummary summary = summary(loan, clients.requireOwner(loan));
        List<InstallmentView> schedule = loan.installments().stream().map(InstallmentView::of).toList();
        return new LoanDetail(summary, schedule, ScheduleTotals.of(schedule));
    }

    private LoanSummary summary(Loan loan, long clientId) {
        return LoanSummary.of(loan, clientId, balances.calculate(loan.states(), LocalDate.now(clock)));
    }
}
