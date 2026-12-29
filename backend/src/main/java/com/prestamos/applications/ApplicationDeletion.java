package com.prestamos.applications;

public interface ApplicationDeletion {

    /** Exige una transacción abierta con el cliente bloqueado. Devuelve cuántas solicitudes borró. */
    int deleteAll(long clientId);
}
