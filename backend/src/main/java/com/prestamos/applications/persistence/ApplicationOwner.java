package com.prestamos.applications.persistence;

/** Cliente de una solicitud, nulo si llegó del portal y aún no está verificada */
public record ApplicationOwner(Long clientId) {}
