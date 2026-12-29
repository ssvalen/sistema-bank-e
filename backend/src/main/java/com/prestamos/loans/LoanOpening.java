package com.prestamos.loans;

public interface LoanOpening {

    /** Exige una transacción abierta (propagación MANDATORY). Devuelve el id del préstamo. */
    long open(OpenLoanCommand command);
}
