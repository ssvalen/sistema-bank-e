package com.prestamos.applications.domain;

import java.math.BigDecimal;

/** Datos necesarios para registrar una solicitud, sin cliente si llega del portal público */
public record NewApplication(Long clientId, long productId, BigDecimal requestedAmount, int requestedTerm,
                             String purpose, BigDecimal monthlyIncome, String occupation, String notes) {}
