package com.prestamos.clients;

public interface ClientDirectory {

    boolean isActive(long clientId);

    /** Bloquea la fila hasta el fin de la transacción. NOT_FOUND si no está activo. */
    void lockActive(long clientId);
}
