package com.prestamos.applications.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;

/** Modelo de préstamo que fija la tasa y los límites, y que se desactiva en lugar de borrarse */
@Entity
@Table(name = "loan_product")
public class LoanProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private BigDecimal annualRate;

    private BigDecimal minAmount;

    private BigDecimal maxAmount;

    private int minTerm;

    private int maxTerm;

    private boolean active;

    private Instant updatedAt;

    private Long updatedBy;

    @Version
    private int version;

    protected LoanProduct() {}

    public LoanProduct(ProductData data, long userId, Instant at) {
        update(data, true, userId, at);
    }

    public final void update(ProductData data, boolean active, long userId, Instant at) {
        set(data);
        this.active = active;
        updatedBy = userId;
        updatedAt = at;
    }

    private void set(ProductData data) {
        name = data.name();
        annualRate = data.annualRate();
        minAmount = data.minAmount();
        maxAmount = data.maxAmount();
        minTerm = data.minTerm();
        maxTerm = data.maxTerm();
    }

    public ProductTerms terms() {
        return new ProductTerms(annualRate, minAmount, maxAmount, minTerm, maxTerm, active);
    }

    public boolean allowsAmount(BigDecimal amount) {
        return amount.compareTo(minAmount) >= 0 && amount.compareTo(maxAmount) <= 0;
    }

    public long id() {
        return id;
    }

    public String name() {
        return name;
    }

    public BigDecimal annualRate() {
        return annualRate;
    }

    public BigDecimal minAmount() {
        return minAmount;
    }

    public BigDecimal maxAmount() {
        return maxAmount;
    }

    public int minTerm() {
        return minTerm;
    }

    public int maxTerm() {
        return maxTerm;
    }

    public boolean active() {
        return active;
    }

    public int version() {
        return version;
    }
}
