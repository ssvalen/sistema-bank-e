package com.prestamos.shared.error;

/** Indica que se agotó el plazo sin saber si la operación terminó, por lo que conviene repetirla con la misma clave */
public class OutcomeUnknownException extends RuntimeException {

    public OutcomeUnknownException(String detail, Throwable cause) {
        super(detail, cause);
    }
}
