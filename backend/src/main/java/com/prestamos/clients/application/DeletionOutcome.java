package com.prestamos.clients.application;

/** Resultado de eliminar a un cliente según tenga préstamos y saldo pendiente */
public enum DeletionOutcome {
    PHYSICAL, LOGICAL, BLOCKED
}
