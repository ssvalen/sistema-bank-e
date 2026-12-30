package com.prestamos.payments.domain;

/** Indica que hay atraso, que la cuota en curso no está pagada o que no quedan cuotas posteriores */
public class PrepaymentNotAllowedException extends RuntimeException {

    public PrepaymentNotAllowedException() {
        super("El abono exige la cuota en curso pagada, sin atraso y con cuotas posteriores");
    }
}
