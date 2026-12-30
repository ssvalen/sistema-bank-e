package com.prestamos.payments.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.math.BigDecimal;
import java.time.Instant;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Registro compensatorio que anula un pago sin modificarlo */
@Entity
@Immutable
public class PaymentReversal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private long paymentId;

    private String reason;

    private String idempotencyKey;

    @JdbcTypeCode(SqlTypes.CHAR)
    private String requestHash;

    private BigDecimal principalBalanceAfter;

    private Instant createdAt;

    private long createdBy;

    protected PaymentReversal() {}

    public PaymentReversal(long paymentId, String reason, String idempotencyKey, String requestHash,
            BigDecimal principalBalanceAfter, Instant createdAt, long createdBy) {
        this.paymentId = paymentId;
        this.reason = reason;
        this.idempotencyKey = idempotencyKey;
        this.requestHash = requestHash;
        this.principalBalanceAfter = principalBalanceAfter;
        this.createdAt = createdAt;
        this.createdBy = createdBy;
    }

    public long id() {
        return id;
    }

    public long paymentId() {
        return paymentId;
    }

    public String reason() {
        return reason;
    }

    public String requestHash() {
        return requestHash;
    }

    public BigDecimal principalBalanceAfter() {
        return principalBalanceAfter;
    }

    public Instant createdAt() {
        return createdAt;
    }

    public long createdBy() {
        return createdBy;
    }
}
