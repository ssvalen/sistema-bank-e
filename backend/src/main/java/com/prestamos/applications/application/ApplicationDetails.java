package com.prestamos.applications.application;

import com.prestamos.applications.domain.LoanApplication;

/** Solicitud con el nombre de quien la decidió y su préstamo, nulos si no aplican. */
public record ApplicationDetails(LoanApplication application, String decidedBy, Long loanId) {}
