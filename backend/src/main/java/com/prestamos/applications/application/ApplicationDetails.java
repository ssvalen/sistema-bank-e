package com.prestamos.applications.application;

import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.loans.ApprovedLoan;

/** Solicitud con los nombres de su modelo, su responsable y quien la decidió, y su préstamo si lo tiene */
public record ApplicationDetails(LoanApplication application, String productName, String assignedTo,
                                 String decidedBy, ApprovedLoan loan) {}
