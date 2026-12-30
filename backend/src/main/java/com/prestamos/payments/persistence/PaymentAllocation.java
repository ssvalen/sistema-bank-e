package com.prestamos.payments.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import org.hibernate.annotations.Immutable;

/** Parte guardada de un pago que cubrió una cuota, tan inalterable como el pago */
@Entity
@Immutable
public class PaymentAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payment_id")
    private Payment payment;

    private long installmentId;

    private BigDecimal principal;

    private BigDecimal interest;

    protected PaymentAllocation() {}

    PaymentAllocation(Payment payment, long installmentId, BigDecimal interest, BigDecimal principal) {
        this.payment = payment;
        this.installmentId = installmentId;
        this.interest = interest;
        this.principal = principal;
    }

    public long installmentId() {
        return installmentId;
    }

    public BigDecimal principal() {
        return principal;
    }

    public BigDecimal interest() {
        return interest;
    }
}
