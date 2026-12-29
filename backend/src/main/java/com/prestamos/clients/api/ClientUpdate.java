package com.prestamos.clients.api;

import com.prestamos.clients.domain.ClientData;
import com.prestamos.clients.domain.DocumentType;
import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Datos validados para editar un cliente, con la versión que detecta cambios de otro usuario */
@ValidDocument
record ClientUpdate(
        @NotNull DocumentType documentType,
        @NotBlank String documentNumber,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String firstName,
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String lastName,
        @NotNull @ValidBirthDate LocalDate birthDate,
        @NotBlank @Size(max = 250) @SafeText(multiline = true) String address,
        @NotBlank @Email @Size(max = 254) @SafeText String email,
        @NotNull @Pattern(regexp = "\\+?[0-9]{8,15}", message = "Debe tener de 8 a 15 dígitos") String phone,
        @Size(max = 15) @Pattern(regexp = "[ -~]*", message = "Contiene caracteres no permitidos")
        String nit,
        @NotNull @Min(0) Integer version) implements ClientData {

    ClientUpdate {
        documentNumber = Texts.strip(documentNumber);
        firstName = Texts.strip(firstName);
        lastName = Texts.strip(lastName);
        address = Texts.strip(address);
        email = Texts.strip(email);
        phone = Texts.strip(phone);
        nit = Texts.stripToNull(nit);
    }
}
