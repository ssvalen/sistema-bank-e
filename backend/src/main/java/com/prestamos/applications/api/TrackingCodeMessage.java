package com.prestamos.applications.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Código de seguimiento que se entrega al enviar una solicitud y se recibe para consultarla */
record TrackingCodeMessage(@NotBlank @Size(max = 100) String trackingCode) {

    // El código es secreto y no debe llegar a un registro.
    @Override
    public String toString() {
        return "TrackingCodeMessage";
    }
}
