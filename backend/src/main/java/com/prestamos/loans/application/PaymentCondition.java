package com.prestamos.loans.application;

/** Indica si un préstamo activo está al día o en atraso, se calcula al consultar y no se guarda */
public enum PaymentCondition {
    CURRENT, OVERDUE
}
