package com.prestamos.applications.api;

import com.prestamos.applications.domain.NewApplication;
import com.prestamos.applications.domain.Submission;
import com.prestamos.clients.api.AsciiEmail;
import com.prestamos.clients.api.ValidBirthDate;
import com.prestamos.clients.api.ValidDocument;
import com.prestamos.clients.domain.ClientData;
import com.prestamos.clients.domain.DocumentType;
import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Datos declarados por un visitante, validados como los de un cliente y los de una solicitud */
@ValidDocument
record PublicApplicationInput(
        @NotNull DocumentType documentType,
        @NotBlank String documentNumber,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String firstName,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String lastName,
        @NotNull @ValidBirthDate LocalDate birthDate,
        @NotBlank @Size(max = 250) @SafeText(multiline = true) String address,
        @NotBlank @Size(max = 254) @AsciiEmail String email,
        @NotNull @Pattern(regexp = "\\+?[0-9]{8,15}", message = "Debe tener de 8 a 15 dígitos") String phone,
        @Size(max = 15) @Pattern(regexp = "[ -~]*", message = "Contiene caracteres no permitidos")
        String nit,
        @NotNull Long productId,
        @NotNull @Positive @Money BigDecimal requestedAmount,
        @NotNull @Positive Integer requestedTerm,
        @NotBlank @Size(max = 250) @SafeText String purpose,
        @NotNull @PositiveOrZero @Money BigDecimal monthlyIncome,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String occupation,
        @NotBlank @Size(max = 20) String privacyVersion) implements ClientData {

    PublicApplicationInput {
        documentNumber = Texts.strip(documentNumber);
        firstName = Texts.strip(firstName);
        lastName = Texts.strip(lastName);
        address = Texts.strip(address);
        email = Texts.strip(email);
        phone = Texts.strip(phone);
        nit = Texts.stripToNull(nit);
        purpose = Texts.strip(purpose);
        occupation = Texts.strip(occupation);
    }

    Submission submission(UUID key) {
        return new Submission(key, new NewApplication(null, productId, requestedAmount, requestedTerm, purpose,
                monthlyIncome, occupation, null), this, privacyVersion);
    }
}
