package com.prestamos.loans.persistence;

import com.prestamos.loans.InstallmentStatus;
import com.prestamos.loans.OpenLoanCommand;
import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.loans.domain.PrincipalBreakdown;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.hibernate.annotations.SQLRestriction;

/** Préstamo con las condiciones aprobadas, que queda pagado cuando lo están todas sus cuotas */
@Entity
public class Loan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private long applicationId;

    private BigDecimal principal;

    private BigDecimal annualRate;

    private int termMonths;

    private LocalDate disbursementDate;

    @Enumerated(EnumType.STRING)
    private LoanStatus status;

    private Instant createdAt;

    private long createdBy;

    private BigDecimal principalPrepaid;

    private int scheduleVersion;

    // Solo las vigentes. Las de versiones anteriores se conservan, pero no cuentan para ningún saldo.
    @OneToMany(mappedBy = "loan", cascade = CascadeType.PERSIST)
    @SQLRestriction("version_to IS NULL")
    @OrderBy("number")
    private List<Installment> installments = new ArrayList<>();

    protected Loan() {}

    public Loan(OpenLoanCommand command, List<InstallmentPlan> schedule, Instant createdAt, long createdBy) {
        this.applicationId = command.applicationId();
        this.principal = command.principal();
        this.annualRate = command.annualRate();
        this.termMonths = command.termMonths();
        this.disbursementDate = command.disbursementDate();
        this.status = LoanStatus.ACTIVE;
        this.createdAt = createdAt;
        this.createdBy = createdBy;
        this.principalPrepaid = Amounts.ZERO;
        this.scheduleVersion = 1;
        add(schedule);
    }

    public void update(List<InstallmentState> states) {
        Map<Integer, InstallmentState> byNumber = states.stream()
                .collect(Collectors.toMap(InstallmentState::number, Function.identity()));
        installments.forEach(installment -> installment.update(byNumber.get(installment.number())));
        // Un reverso devuelve a activo un préstamo pagado.
        status = installments.stream().allMatch(i -> i.status() == InstallmentStatus.PAID)
                ? LoanStatus.PAID_OFF : LoanStatus.ACTIVE;
    }

    /** Cierra las cuotas vigentes desde ese número. Hay que escribirlo en la base antes de replaceClosed. */
    public void closeFrom(int number) {
        List<Installment> closed = installments.stream().filter(i -> i.number() >= number).toList();
        closed.forEach(installment -> installment.close(scheduleVersion));
        installments.removeAll(closed);
    }

    /** Abre otra versión del cronograma con estas cuotas y suma a lo abonado el importe, negativo al revertir. */
    public void replaceClosed(List<InstallmentPlan> replacement, BigDecimal prepaid) {
        scheduleVersion++;
        principalPrepaid = principalPrepaid.add(prepaid);
        add(replacement);
    }

    private void add(List<InstallmentPlan> schedule) {
        schedule.forEach(plan -> installments.add(new Installment(this, plan, scheduleVersion)));
        PrincipalBreakdown.requireConsistent(principal, principalPrepaid, states());
    }

    /** Capital abonado sin revertir. */
    public BigDecimal principalPrepaid() {
        return principalPrepaid;
    }

    public int scheduleVersion() {
        return scheduleVersion;
    }

    public long id() {
        return id;
    }

    public long applicationId() {
        return applicationId;
    }

    public BigDecimal principal() {
        return principal;
    }

    public BigDecimal annualRate() {
        return annualRate;
    }

    public int termMonths() {
        return termMonths;
    }

    public LocalDate disbursementDate() {
        return disbursementDate;
    }

    public LoanStatus status() {
        return status;
    }

    public List<Installment> installments() {
        return installments;
    }

    public List<InstallmentState> states() {
        return installments.stream().map(Installment::state).toList();
    }
}
