package com.prestamos.payments.persistence;

/** Distingue un pago normal de uno que liquida el préstamo */
public enum PaymentKind {
    REGULAR, SETTLEMENT
}
