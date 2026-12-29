package com.prestamos.applications;

/** Permite al módulo de clientes borrar las solicitudes de un cliente que se elimina */
public interface ApplicationDeletion {

    /** Exige una transacción abierta con el cliente bloqueado. Devuelve cuántas solicitudes borró. */
    int deleteAll(long clientId);
}
