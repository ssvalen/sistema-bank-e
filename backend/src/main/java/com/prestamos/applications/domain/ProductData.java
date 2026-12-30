package com.prestamos.applications.domain;

import java.math.BigDecimal;

/** Datos de un modelo de préstamo que define el supervisor */
public interface ProductData {

    String name();

    BigDecimal annualRate();

    BigDecimal minAmount();

    BigDecimal maxAmount();

    Integer minTerm();

    Integer maxTerm();
}
