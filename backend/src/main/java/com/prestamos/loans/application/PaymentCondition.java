package com.prestamos.loans.application;

/** Condición de un préstamo activo, al día o en atraso, que se calcula al consultar y no se guarda */
public enum PaymentCondition {
    CURRENT, OVERDUE
}
