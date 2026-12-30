package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationDetails;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.loans.ApprovedLoan;
import java.math.BigDecimal;
import java.time.Instant;

/** Solicitud tal como la recibe la interfaz, con su responsable, su decisión y el préstamo que originó */
record ApplicationResponse(long id, Long clientId, boolean verified, long productId, String productName,
                           BigDecimal annualRate, BigDecimal minAmount, int minTerm, int maxTerm,
                           BigDecimal requestedAmount,
                           int requestedTerm, String purpose, BigDecimal monthlyIncome, String occupation,
                           String notes, ApplicationStatus status, int version, Instant createdAt,
                           String assignedTo, Instant assignedAt, boolean assignedToMe, String decisionNote,
                           String decidedBy, Instant decidedAt, Long loanId, BigDecimal approvedAmount,
                           Integer approvedTerm) {

    static ApplicationResponse from(ApplicationDetails details, long userId) {
        LoanApplication application = details.application();
        ApprovedLoan loan = details.loan();
        return new ApplicationResponse(application.id(), application.clientId(), application.isVerified(),
                application.productId(),
                details.productName(), application.annualRate(), application.minAmount(), application.minTerm(),
                application.maxTerm(), application.requestedAmount(), application.requestedTerm(),
                application.purpose(), application.monthlyIncome(), application.occupation(), application.notes(),
                application.status(), application.version(), application.createdAt(), details.assignedTo(),
                application.assignedAt(), application.isAssignedTo(userId), application.decisionNote(),
                details.decidedBy(), application.decidedAt(), loan == null ? null : loan.id(),
                loan == null ? null : loan.principal(), loan == null ? null : loan.termMonths());
    }
}
