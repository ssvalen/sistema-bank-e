package com.prestamos.loans;

/** Permite abrir un préstamo dentro de la misma transacción que aprueba la solicitud */
public interface LoanOpening {

    /** Exige una transacción abierta (propagación MANDATORY). Devuelve el id del préstamo. */
    long open(OpenLoanCommand command);
}
