package com.prestamos.applications.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.Immutable;

/** Cambio de responsable de una solicitud, que queda en su historial y no se edita */
@Entity
@Immutable
@Table(name = "application_assignment")
public class ApplicationAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private long applicationId;

    private Long assignedFrom;

    private long assignedTo;

    private String reason;

    private Instant createdAt;

    private long createdBy;

    protected ApplicationAssignment() {}

    // El motivo solo falta cuando alguien toma para sí una solicitud sin responsable.
    public ApplicationAssignment(LoanApplication application, long assignedTo, String reason, long createdBy,
            Instant createdAt) {
        applicationId = application.id();
        assignedFrom = application.assignedTo();
        this.assignedTo = assignedTo;
        this.reason = reason;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public Long assignedFrom() {
        return assignedFrom;
    }

    public long assignedTo() {
        return assignedTo;
    }

    public String reason() {
        return reason;
    }

    public Instant createdAt() {
        return createdAt;
    }

    public long createdBy() {
        return createdBy;
    }
}
