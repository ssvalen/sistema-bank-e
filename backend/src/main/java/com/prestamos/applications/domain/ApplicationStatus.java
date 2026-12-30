package com.prestamos.applications.domain;

/** Estados de una solicitud, que ya no cambia una vez aprobada o rechazada */
public enum ApplicationStatus {
    IN_PROCESS, APPROVED, REJECTED
}
