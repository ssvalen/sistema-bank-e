package com.prestamos.payments.persistence;

/** Distingue un pago normal de uno que liquida el préstamo o abona a capital */
public enum PaymentKind {
    REGULAR, SETTLEMENT, PRINCIPAL
}
