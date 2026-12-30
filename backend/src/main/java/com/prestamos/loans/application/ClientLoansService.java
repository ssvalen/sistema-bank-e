package com.prestamos.loans.application;

import com.prestamos.applications.ClientApplications;
import com.prestamos.loans.ApprovedLoan;
import com.prestamos.loans.ClientLoans;
import com.prestamos.loans.persistence.LoanReference;
import com.prestamos.loans.persistence.LoanRepository;
import com.prestamos.loans.persistence.LoanStatus;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Responde qué préstamos tiene un cliente, uno activo equivale a tener saldo pendiente */
@Service
@Transactional(readOnly = true)
class ClientLoansService implements ClientLoans {

    private final LoanRepository loans;
    private final ClientApplications applications;

    ClientLoansService(LoanRepository loans, ClientApplications applications) {
        this.loans = loans;
        this.applications = applications;
    }

    @Override
    public int countLoans(long clientId) {
        return IdBatches.of(applications.findApplicationIds(clientId))
                .mapToInt(loans::countByApplicationIdIn)
                .sum();
    }

    // Un préstamo deja de estar activo solo cuando no queda nada por pagar.
    @Override
    public boolean hasOutstandingBalance(long clientId) {
        return IdBatches.of(applications.findApplicationIds(clientId))
                .anyMatch(batch -> loans.existsByApplicationIdInAndStatus(batch, LoanStatus.ACTIVE));
    }

    @Override
    public Map<Long, Long> findLoanIds(Collection<Long> applicationIds) {
        return IdBatches.of(applicationIds)
                .flatMap(batch -> loans.findReferences(batch).stream())
                .collect(Collectors.toMap(LoanReference::applicationId, LoanReference::loanId));
    }

    @Override
    public Map<Long, ApprovedLoan> findApprovedLoans(Collection<Long> applicationIds) {
        return IdBatches.of(applicationIds)
                .flatMap(batch -> loans.findReferences(batch).stream())
                .collect(Collectors.toMap(LoanReference::applicationId,
                        loan -> new ApprovedLoan(loan.loanId(), loan.principal(), loan.termMonths())));
    }
}
