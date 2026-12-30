package com.prestamos.loans.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.persistence.Installment;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.loans.persistence.LoanRepository;
import com.prestamos.loans.persistence.LoanStatus;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Entrega los préstamos listos para cobrar y guarda lo pagado de cada cuota */
@Service
class LoanPaymentsService implements LoanPayments {

    private final LoanRepository loans;
    private final ActiveClients clients;

    LoanPaymentsService(LoanRepository loans, ActiveClients clients) {
        this.loans = loans;
        this.clients = clients;
    }

    @Override
    @Transactional(readOnly = true)
    public PayableLoan find(long loanId) {
        return payable(loans.findWithInstallments(loanId));
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public PayableLoan lock(long loanId) {
        return payable(loans.findLocked(loanId));
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public PayableLoan lockWithClient(long loanId) {
        clients.lockOwnerOf(loans.findApplicationId(loanId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND)));
        return lock(loanId);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void update(long loanId, List<InstallmentState> installments) {
        loans.findById(loanId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND)).update(installments);
    }

    private PayableLoan payable(Optional<Loan> found) {
        Loan loan = found.orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        clients.requireOwner(loan);
        return new PayableLoan(loan.id(), loan.status() == LoanStatus.ACTIVE, loan.states(),
                loan.installments().stream().collect(Collectors.toMap(Installment::id, Installment::number)));
    }
}
