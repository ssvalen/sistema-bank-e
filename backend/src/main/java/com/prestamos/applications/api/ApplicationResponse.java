package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationDetails;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import java.math.BigDecimal;
import java.time.Instant;

/** Solicitud tal como la recibe la interfaz, con su decisión y el préstamo que originó */
record ApplicationResponse(long id, long clientId, long productId, BigDecimal requestedAmount, int requestedTerm,
                           String purpose, BigDecimal monthlyIncome, String occupation, String notes,
                           ApplicationStatus status, int version, Instant createdAt, String decisionNote,
                           String decidedBy, Instant decidedAt, Long loanId) {

    static ApplicationResponse from(ApplicationDetails details) {
        LoanApplication application = details.application();
        return new ApplicationResponse(application.id(), application.clientId(), application.productId(),
                application.requestedAmount(), application.requestedTerm(), application.purpose(),
                application.monthlyIncome(), application.occupation(), application.notes(), application.status(),
                application.version(), application.createdAt(), application.decisionNote(), details.decidedBy(),
                application.decidedAt(), details.loanId());
    }
}
