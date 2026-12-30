package com.prestamos.applications.application;

import com.prestamos.clients.api.AsciiEmail;
import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Entidad y contacto que muestra el portal y su tope de solicitudes sin atender, comprobados al arrancar */
@Validated
@ConfigurationProperties("app.portal")
public record PortalSettings(
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String entityName,
        @Size(min = 8, max = 20) @Pattern(regexp = "\\+?[0-9]+([ -][0-9]+)*",
                message = "Solo admite dígitos, con espacios o guiones entre ellos y un + inicial")
        String contactPhone,
        @Size(max = 254) @AsciiEmail String contactEmail,
        @NotNull @Min(1) @Max(100_000) Integer maxPending) {

    // Un contacto vacío equivale a no tenerlo.
    public PortalSettings {
        entityName = Texts.strip(entityName);
        contactPhone = Texts.stripToNull(contactPhone);
        contactEmail = Texts.stripToNull(contactEmail);
    }
}
