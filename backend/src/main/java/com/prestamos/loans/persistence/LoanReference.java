package com.prestamos.loans.persistence;

/** Relación entre una solicitud y el préstamo que originó */
public record LoanReference(long applicationId, long loanId) {}
