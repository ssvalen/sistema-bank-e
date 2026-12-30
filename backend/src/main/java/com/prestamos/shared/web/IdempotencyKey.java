package com.prestamos.shared.web;

import com.prestamos.shared.error.ApiException;
import java.util.UUID;
import java.util.regex.Pattern;

/** Lee la cabecera que identifica cada operación, que debe ser un UUID completo */
public final class IdempotencyKey {

    public static final String HEADER = "Idempotency-Key";

    // UUID.fromString admite grupos incompletos.
    private static final Pattern FORMAT = Pattern.compile("[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}");

    private IdempotencyKey() {}

    public static UUID parse(String key) {
        if (!FORMAT.matcher(key).matches()) {
            throw ApiException.invalidField(HEADER, "Debe ser un UUID");
        }
        return UUID.fromString(key);
    }
}
