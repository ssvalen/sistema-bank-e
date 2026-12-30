package com.prestamos.applications.application;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;

/** Aviso de privacidad vigente, cuya versión acepta quien envía una solicitud */
public record PrivacyNotice(String version, String text) {

    // La columna que guarda la versión admite 20 caracteres.
    private static final String VERSION_FORMAT = "[A-Za-z0-9.-]{1,20}";

    public PrivacyNotice {
        if (!version.matches(VERSION_FORMAT) || text.isBlank()) {
            throw new IllegalArgumentException("El aviso de privacidad no tiene una versión válida o está vacío");
        }
    }

    /** Lee un archivo con la versión en la primera línea y el texto después. */
    static PrivacyNotice read(Resource file) {
        try {
            String[] parts = file.getContentAsString(StandardCharsets.UTF_8).replace("\r\n", "\n").split("\n", 2);
            return new PrivacyNotice(parts[0].strip(), parts.length < 2 ? "" : parts[1].strip());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
