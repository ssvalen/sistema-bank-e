package com.prestamos.loans.persistence;

import java.math.BigDecimal;

/** Relación entre una solicitud y el préstamo que originó, con el monto y el plazo aprobados */
public record LoanReference(long applicationId, long loanId, BigDecimal principal, int termMonths) {}
