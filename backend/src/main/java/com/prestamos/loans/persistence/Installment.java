package com.prestamos.loans.persistence;

import com.prestamos.loans.InstallmentStatus;
import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PendingInstallment;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Cuota guardada de un préstamo, cuyo estado se deduce siempre de lo pagado */
@Entity
public class Installment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loan_id")
    private Loan loan;

    private int number;

    private LocalDate dueDate;

    private BigDecimal principalDue;

    private BigDecimal interestDue;

    private BigDecimal principalPaid;

    private BigDecimal interestPaid;

    private BigDecimal interestWaived;

    @Enumerated(EnumType.STRING)
    private InstallmentStatus status;

    private int versionFrom;

    // Última versión del cronograma que incluye la cuota, nula mientras está vigente.
    private Integer versionTo;

    protected Installment() {}

    Installment(Loan loan, InstallmentPlan plan, int versionFrom) {
        this.loan = loan;
        this.number = plan.number();
        this.dueDate = plan.dueDate();
        this.principalDue = plan.principalDue();
        this.interestDue = plan.interestDue();
        this.principalPaid = Amounts.ZERO;
        this.interestPaid = Amounts.ZERO;
        this.interestWaived = Amounts.ZERO;
        this.status = InstallmentStatus.PENDING;
        this.versionFrom = versionFrom;
    }

    void close(int lastVersion) {
        if (status != InstallmentStatus.PENDING) {
            throw new IllegalStateException("Solo se cierra una cuota sin nada cobrado");
        }
        versionTo = lastVersion;
    }

    void update(InstallmentState state) {
        principalPaid = state.principalPaid();
        interestPaid = state.interestPaid();
        interestWaived = state.interestWaived();
        if (PendingInstallment.from(state).isPaid()) {
            status = InstallmentStatus.PAID;
        } else if (principalPaid.add(interestPaid).signum() == 0) {
            status = InstallmentStatus.PENDING;
        } else {
            status = InstallmentStatus.PARTIAL;
        }
    }

    public long id() {
        return id;
    }

    public int number() {
        return number;
    }

    public BigDecimal totalDue() {
        return principalDue.add(interestDue);
    }

    public InstallmentStatus status() {
        return status;
    }

    public InstallmentPlan plan() {
        return new InstallmentPlan(number, dueDate, principalDue, interestDue);
    }

    public InstallmentState state() {
        return new InstallmentState(number, dueDate, principalDue, interestDue, principalPaid, interestPaid,
                interestWaived);
    }
}
