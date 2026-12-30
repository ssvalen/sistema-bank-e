package com.prestamos.loans;

import com.prestamos.loans.domain.InstallmentPlan;
import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;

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

    /** Abre una versión del cronograma en la que estas cuotas sustituyen a las que siguen (propagación MANDATORY). */
    void prepay(long loanId, BigDecimal amount, List<InstallmentPlan> replacement);

    /**
     * Abre una versión con las cuotas anteriores al último abono vigente y las devuelve (propagación MANDATORY).
     * laterReversed es el número de abonos posteriores a él, todos ya revertidos.
     */
    List<InstallmentState> revertPrepayment(long loanId, BigDecimal amount, int laterReversed);

    /** Número de cada cuota, esté vigente o no. */
    Map<Long, Integer> installmentNumbers(Collection<Long> installmentIds);
}
