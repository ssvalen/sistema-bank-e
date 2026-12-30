package com.prestamos.clients;

import com.prestamos.clients.domain.DocumentType;
import java.util.Optional;

/** Permite a otros módulos comprobar que un cliente sigue activo y bloquearlo mientras operan con él */
public interface ClientDirectory {

    boolean isActive(long clientId);

    Optional<Long> findActive(DocumentType documentType, String documentNumber);

    /** Bloquea la fila hasta el fin de la transacción. NOT_FOUND si no está activo. */
    void lockActive(long clientId);
}
