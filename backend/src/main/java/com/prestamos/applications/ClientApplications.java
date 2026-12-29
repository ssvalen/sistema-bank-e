package com.prestamos.applications;

import java.util.List;

// Implementa: módulo applications. Usa: loans.
public interface ClientApplications {
    List<Long> findApplicationIds(long clientId);
    long clientIdOf(long applicationId);
}
