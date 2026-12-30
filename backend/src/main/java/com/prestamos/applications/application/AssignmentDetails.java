package com.prestamos.applications.application;

import java.time.Instant;

/** Cambio de responsable con los nombres de quienes intervinieron, sin el anterior si no lo había */
public record AssignmentDetails(String assignedFrom, String assignedTo, String assignedBy, Instant assignedAt,
                                String reason) {}
