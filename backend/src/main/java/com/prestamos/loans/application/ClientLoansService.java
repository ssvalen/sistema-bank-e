package com.prestamos.loans.application;

import com.prestamos.applications.ClientApplications;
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
        return loans.countByApplicationIdIn(applications.findApplicationIds(clientId));
    }

    // Un préstamo deja de estar activo solo cuando no queda nada por pagar.
    @Override
    public boolean hasOutstandingBalance(long clientId) {
        return loans.existsByApplicationIdInAndStatus(applications.findApplicationIds(clientId), LoanStatus.ACTIVE);
    }

    @Override
    public Map<Long, Long> findLoanIds(Collection<Long> applicationIds) {
        if (applicationIds.isEmpty()) {
            return Map.of();
        }
        return loans.findReferences(applicationIds).stream()
                .collect(Collectors.toMap(LoanReference::applicationId, LoanReference::loanId));
    }
}
