package com.prestamos.applications.application;

import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.ProductTerms;

/** Modelo creado o editado, con las condiciones que tenía antes, nulas si es nuevo */
public record ProductChange(ProductTerms before, LoanProduct product) {}
