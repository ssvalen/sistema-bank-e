package com.prestamos.applications.application;

/** Solicitud recién vinculada, que indica si el documento declarado es el del cliente elegido aunque no se exija */
public record VerifiedApplication(ApplicationDetails details, boolean documentMatches) {}
