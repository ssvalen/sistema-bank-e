package com.prestamos.applications.api;

import com.prestamos.applications.domain.NewApplication;
import com.prestamos.clients.Texts;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

record ApplicationInput(
        @NotNull Long productId,
        @NotNull @Positive @Digits(integer = 17, fraction = 2) BigDecimal requestedAmount,
        @NotNull @Positive Integer requestedTerm,
        @NotBlank @Size(max = 250) String purpose,
        @NotNull @PositiveOrZero @Digits(integer = 17, fraction = 2) BigDecimal monthlyIncome,
        @NotBlank @Size(max = 100) String occupation,
        @Size(max = 500) String notes) {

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
