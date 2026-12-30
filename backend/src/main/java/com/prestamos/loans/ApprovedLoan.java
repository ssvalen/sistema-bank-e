package com.prestamos.loans;

import java.math.BigDecimal;

/** Condiciones con las que se aprobó una solicitud, tomadas del préstamo que originó */
public record ApprovedLoan(long id, BigDecimal principal, int termMonths) {}
