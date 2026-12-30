package com.prestamos.loans.application;

import com.prestamos.loans.LoanPayments;
import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.persistence.Installment;
import com.prestamos.loans.persistence.Loan;
import com.prestamos.loans.persistence.LoanRepository;
import com.prestamos.loans.persistence.LoanStatus;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;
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
        loan(loanId).update(installments);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void prepay(long loanId, BigDecimal amount, List<InstallmentPlan> replacement) {
        replaceSchedule(loan(loanId), replacement, amount);
    }

    // Cada abono posterior abrió una versión y su reverso otra.
    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public List<InstallmentState> revertPrepayment(long loanId, BigDecimal amount, int laterReversed) {
        Loan loan = loan(loanId);
        int previousVersion = loan.scheduleVersion() - 2 * laterReversed - 1;
        List<InstallmentPlan> previous =
                loans.findClosedAfter(loanId, previousVersion).stream().map(Installment::plan).toList();
        if (previous.isEmpty()) {
            throw new IllegalStateException("No hay cuotas anteriores al abono");
        }
        replaceSchedule(loan, previous, amount.negate());
        return loan.states();
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, Integer> installmentNumbers(Collection<Long> installmentIds) {
        return IdBatches.of(installmentIds)
                .flatMap(batch -> loans.findInstallments(batch).stream())
                .collect(Collectors.toMap(Installment::id, Installment::number));
    }

    private void replaceSchedule(Loan loan, List<InstallmentPlan> replacement, BigDecimal prepaid) {
        loan.closeFrom(replacement.get(0).number());
        // Hibernate insertaría antes de actualizar y se repetiría el número de una cuota vigente.
        loans.flush();
        loan.replaceClosed(replacement, prepaid);
    }

    private Loan loan(long loanId) {
        return loans.findById(loanId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private PayableLoan payable(Optional<Loan> found) {
        Loan loan = found.orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        clients.requireOwner(loan);
        return new PayableLoan(loan.id(), loan.status() == LoanStatus.ACTIVE, loan.annualRate(), loan.states(),
                loan.installments().stream().collect(Collectors.toMap(Installment::id, Installment::number)));
    }
}
