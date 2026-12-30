package com.prestamos.payments.persistence;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Pago en efectivo confirmado, que no se edita ni se borra */
@Entity
@Immutable
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private long loanId;

    @Enumerated(EnumType.STRING)
    private PaymentKind kind;

    private BigDecimal amount;

    private long receivedBy;

    private Instant paidAt;

    private String idempotencyKey;

    @JdbcTypeCode(SqlTypes.CHAR)
    private String requestHash;

    private BigDecimal principalBalanceAfter;

    private BigDecimal interestWaived;

    private Instant createdAt;

    private long createdBy;

    @OneToMany(mappedBy = "payment", cascade = CascadeType.PERSIST)
    private List<PaymentAllocation> allocations = new ArrayList<>();

    protected Payment() {}

    public Payment(long loanId, PaymentKind kind, BigDecimal amount, long receivedBy, Instant paidAt,
            String idempotencyKey, String requestHash, BigDecimal principalBalanceAfter, BigDecimal interestWaived) {
        this.loanId = loanId;
        this.kind = kind;
        this.amount = amount;
        this.receivedBy = receivedBy;
        this.paidAt = paidAt;
        this.idempotencyKey = idempotencyKey;
        this.requestHash = requestHash;
        this.principalBalanceAfter = principalBalanceAfter;
        this.interestWaived = interestWaived;
        this.createdAt = paidAt;
        this.createdBy = receivedBy;
    }

    public void allocate(long installmentId, BigDecimal interest, BigDecimal principal) {
        allocations.add(new PaymentAllocation(this, installmentId, interest, principal));
    }

    public long id() {
        return id;
    }

    public long loanId() {
        return loanId;
    }

    public PaymentKind kind() {
        return kind;
    }

    public BigDecimal amount() {
        return amount;
    }

    public long receivedBy() {
        return receivedBy;
    }

    public Instant paidAt() {
        return paidAt;
    }

    public String requestHash() {
        return requestHash;
    }

    public BigDecimal principalBalanceAfter() {
        return principalBalanceAfter;
    }

    /** Cero salvo en una liquidación. */
    public BigDecimal interestWaived() {
        return interestWaived;
    }

    /** Vacío en un abono a capital, que no se reparte entre cuotas. */
    public List<PaymentAllocation> allocations() {
        return allocations;
    }
}
