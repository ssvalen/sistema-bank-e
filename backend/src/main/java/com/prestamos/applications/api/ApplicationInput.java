package com.prestamos.applications.api;

import com.prestamos.applications.domain.NewApplication;
import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Datos validados para registrar una solicitud a nombre de un cliente */
record ApplicationInput(
        @NotNull Long productId,
        @NotNull @Positive @Money BigDecimal requestedAmount,
        @NotNull @Positive Integer requestedTerm,
        @NotBlank @Size(max = 250) @SafeText String purpose,
        @NotNull @PositiveOrZero @Money BigDecimal monthlyIncome,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String occupation,
        @Size(max = 500) @SafeText(multiline = true) String notes) {

    ApplicationInput {
        purpose = Texts.strip(purpose);
        occupation = Texts.strip(occupation);
        notes = Texts.stripToNull(notes);
    }

    NewApplication forClient(long clientId) {
        return new NewApplication(clientId, productId, requestedAmount, requestedTerm, purpose, monthlyIncome,
                occupation, notes);
    }
}
