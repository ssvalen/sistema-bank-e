package com.prestamos.applications.domain;

import java.math.BigDecimal;

/** Datos necesarios para registrar una solicitud, antes de que tenga estado */
public record NewApplication(long clientId, long productId, BigDecimal requestedAmount, int requestedTerm,
                             String purpose, BigDecimal monthlyIncome, String occupation, String notes) {}
