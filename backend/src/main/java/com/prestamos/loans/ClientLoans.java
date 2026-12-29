package com.prestamos.loans;

import java.util.Collection;
import java.util.Map;

public interface ClientLoans {

    int countLoans(long clientId);

    boolean hasOutstandingBalance(long clientId);

    /** Relaciona cada solicitud con su préstamo. Omite las que no tienen. */
    Map<Long, Long> findLoanIds(Collection<Long> applicationIds);
}
