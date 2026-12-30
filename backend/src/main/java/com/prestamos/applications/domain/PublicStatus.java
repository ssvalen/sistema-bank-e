package com.prestamos.applications.domain;

/** Avance de una solicitud que puede ver quien tiene su código, sin más detalle */
public enum PublicStatus {
    RECEIVED, IN_REVIEW, APPROVED, REJECTED;

    public static PublicStatus of(LoanApplication application) {
        return switch (application.status()) {
            case IN_PROCESS -> application.assignedTo() == null ? RECEIVED : IN_REVIEW;
            case APPROVED -> APPROVED;
            case REJECTED -> REJECTED;
        };
    }
}
