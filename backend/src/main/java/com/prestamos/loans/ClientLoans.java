package com.prestamos.loans;

import java.util.Collection;
import java.util.Map;

/** Informa a otros módulos qué préstamos tiene un cliente y si conserva saldo pendiente */
public interface ClientLoans {

    int countLoans(long clientId);

    boolean hasOutstandingBalance(long clientId);

    /** Relaciona cada solicitud con su préstamo. Omite las que no tienen. */
    Map<Long, Long> findLoanIds(Collection<Long> applicationIds);

    /** Como findLoanIds, pero con el monto y el plazo aprobados. */
    Map<Long, ApprovedLoan> findApprovedLoans(Collection<Long> applicationIds);
}
