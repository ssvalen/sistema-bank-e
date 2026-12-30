package com.prestamos.applications.api;

import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Nuevo responsable de una solicitud y motivo obligatorio del cambio */
record Reassignment(
        @NotNull Long assigneeId,
        @NotBlank @Size(max = 500) @SafeText(multiline = true) String reason,
        @NotNull @Min(0) Integer version) {

    Reassignment {
        reason = Texts.strip(reason);
    }
}
