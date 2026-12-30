package com.prestamos.applications.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;

/** Solicitud de préstamo con las condiciones del modelo y una sola decisión, sin cliente si aún no se verificó */
@Entity
@Table(name = "loan_application")
public class LoanApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long clientId;

    private long productId;

    private BigDecimal annualRate;

    private BigDecimal minAmount;

    private int minTerm;

    private int maxTerm;

    private BigDecimal requestedAmount;

    private int requestedTerm;

    private String purpose;

    private BigDecimal monthlyIncome;

    private String occupation;

    private String notes;

    @Enumerated(EnumType.STRING)
    private ApplicationStatus status;

    private Long assignedTo;

    private Instant assignedAt;

    private String decisionNote;

    private Long decidedBy;

    private Instant decidedAt;

    private Instant createdAt;

    private long createdBy;

    @Version
    private int version;

    protected LoanApplication() {}

    // Conserva las condiciones del modelo para que un cambio posterior no la afecte.
    public LoanApplication(NewApplication data, LoanProduct product, long createdBy, Instant createdAt) {
        clientId = data.clientId();
        productId = product.id();
        annualRate = product.annualRate();
        minAmount = product.minAmount();
        minTerm = product.minTerm();
        maxTerm = product.maxTerm();
        requestedAmount = data.requestedAmount();
        requestedTerm = data.requestedTerm();
        purpose = data.purpose();
        monthlyIncome = data.monthlyIncome();
        occupation = data.occupation();
        notes = data.notes();
        status = ApplicationStatus.IN_PROCESS;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public boolean isAssignedTo(long userId) {
        return assignedTo != null && assignedTo == userId;
    }

    public void assign(long userId, Instant at) {
        requireInProcess();
        assignedTo = userId;
        assignedAt = at;
    }

    public boolean isVerified() {
        return clientId != null;
    }

    public void verify(long clientId) {
        requireInProcess();
        if (isVerified()) {
            throw new IllegalStateException("La solicitud ya tiene cliente");
        }
        this.clientId = clientId;
    }

    public void approve(String comment, long userId, Instant at) {
        if (!isVerified()) {
            throw new IllegalStateException("La solicitud no tiene cliente");
        }
        decide(ApplicationStatus.APPROVED, comment, userId, at);
    }

    public void reject(String reason, long userId, Instant at) {
        decide(ApplicationStatus.REJECTED, reason, userId, at);
    }

    private void decide(ApplicationStatus decision, String note, long userId, Instant at) {
        requireInProcess();
        status = decision;
        decisionNote = note;
        decidedBy = userId;
        decidedAt = at;
    }

    private void requireInProcess() {
        if (status != ApplicationStatus.IN_PROCESS) {
            throw new IllegalStateException("La solicitud ya fue decidida");
        }
    }

    public long id() {
        return id;
    }

    public Long clientId() {
        return clientId;
    }

    public long productId() {
        return productId;
    }

    public BigDecimal annualRate() {
        return annualRate;
    }

    public BigDecimal minAmount() {
        return minAmount;
    }

    public int minTerm() {
        return minTerm;
    }

    public int maxTerm() {
        return maxTerm;
    }

    public BigDecimal requestedAmount() {
        return requestedAmount;
    }

    public int requestedTerm() {
        return requestedTerm;
    }

    public String purpose() {
        return purpose;
    }

    public BigDecimal monthlyIncome() {
        return monthlyIncome;
    }

    public String occupation() {
        return occupation;
    }

    public String notes() {
        return notes;
    }

    public ApplicationStatus status() {
        return status;
    }

    public Long assignedTo() {
        return assignedTo;
    }

    public Instant assignedAt() {
        return assignedAt;
    }

    public String decisionNote() {
        return decisionNote;
    }

    public Long decidedBy() {
        return decidedBy;
    }

    public Instant decidedAt() {
        return decidedAt;
    }

    public Instant createdAt() {
        return createdAt;
    }

    public int version() {
        return version;
    }
}
