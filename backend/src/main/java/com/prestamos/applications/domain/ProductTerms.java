package com.prestamos.applications.domain;

import java.math.BigDecimal;

/** Condiciones de un modelo en un momento dado, para dejar constancia de cada cambio */
public record ProductTerms(BigDecimal annualRate, BigDecimal minAmount, BigDecimal maxAmount, int minTerm, int maxTerm,
                           boolean active) {

    @Override
    public String toString() {
        return "[rate=%s amount=%s-%s term=%d-%d active=%s]".formatted(annualRate.toPlainString(),
                minAmount.toPlainString(), maxAmount.toPlainString(), minTerm, maxTerm, active);
    }
}
