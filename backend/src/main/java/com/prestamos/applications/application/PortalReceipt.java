package com.prestamos.applications.application;

import com.prestamos.applications.domain.TrackingCode;

/** Solicitud recibida, el código que solo se conoce en este momento y si el envío era una repetición */
public record PortalReceipt(long applicationId, TrackingCode code, boolean replayed) {}
