package com.prestamos.applications.application;

/** Solicitud recién vinculada y si el documento declarado es el del cliente elegido, lo que no se exige */
public record VerifiedApplication(ApplicationDetails details, boolean documentMatches) {}
