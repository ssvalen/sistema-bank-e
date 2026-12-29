package com.prestamos.applications.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import org.hibernate.annotations.Immutable;

/** Producto de solo lectura que fija la tasa y los límites de monto y plazo */
@Entity
@Immutable
@Table(name = "loan_product")
public class LoanProduct {

    @Id
    private Long id;

    private String name;

    private BigDecimal annualRate;

    private BigDecimal minAmount;

    private BigDecimal maxAmount;

    private int minTerm;

    private int maxTerm;

    protected LoanProduct() {}

    public boolean allowsAmount(BigDecimal amount) {
        return amount.compareTo(minAmount) >= 0 && amount.compareTo(maxAmount) <= 0;
    }

    public boolean allowsTerm(int months) {
        return months >= minTerm && months <= maxTerm;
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
}
