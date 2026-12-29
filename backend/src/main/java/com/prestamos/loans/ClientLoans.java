package com.prestamos.loans;

import java.util.Optional;

public interface ClientLoans {

    int countLoans(long clientId);

    boolean hasOutstandingBalance(long clientId);

    Optional<Long> findLoanId(long applicationId);
}
