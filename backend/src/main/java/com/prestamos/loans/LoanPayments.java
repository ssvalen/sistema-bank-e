package com.prestamos.loans;

import com.prestamos.loans.domain.InstallmentState;
import java.util.List;

/** Acceso del módulo payments a los préstamos, para bloquearlos y anotar lo pagado */
public interface LoanPayments {

    /** NOT_FOUND si no existe o su cliente no está activo. */
    PayableLoan find(long loanId);

    /** Como find, pero bloquea el préstamo hasta el fin de la transacción (propagación MANDATORY). */
    PayableLoan lock(long loanId);

    /**
     * Como lock, pero bloquea antes al cliente. Lo necesita lo que puede reactivar un préstamo pagado, para que
     * no se elimine al cliente a la vez.
     */
    PayableLoan lockWithClient(long loanId);

    /** Guarda lo pagado de cada cuota y actualiza los estados (propagación MANDATORY). */
    void update(long loanId, List<InstallmentState> installments);
}
