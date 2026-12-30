package com.prestamos.payments.api;

import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Motivo obligatorio de un reverso */
record ReversalInput(@NotBlank @Size(max = 500) @SafeText(multiline = true) String reason) {

    ReversalInput {
        reason = Texts.strip(reason);
    }
}
