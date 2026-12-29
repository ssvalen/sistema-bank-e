package com.prestamos.applications.api;

import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Condiciones con las que se aprueba una solicitud, con la versión que detecta decisiones simultáneas */
record Approval(
        @NotNull @Positive @Money BigDecimal approvedAmount,
        @NotNull @Positive Integer approvedTerm,
        @Size(max = 500) @SafeText(multiline = true) String comment,
        @NotNull @Min(0) Integer version) {

    Approval {
        comment = Texts.stripToNull(comment);
    }
}
