package com.prestamos.applications.domain;

import com.prestamos.clients.domain.ClientData;
import java.math.BigDecimal;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Envío del portal con su clave, los datos declarados y la versión aceptada del aviso de privacidad */
public record Submission(UUID key, NewApplication application, ClientData declared, String privacyVersion) {

    public String keyHash() {
        return Sha256.hex(key.toString());
    }

    /** Resumen de todo lo enviado, para distinguir una repetición de otro envío con la misma clave. */
    public String contentHash() {
        return Sha256.hex(Stream.of(declared.documentType(), declared.documentNumber(), declared.firstName(),
                        declared.lastName(), declared.birthDate(), declared.address(), declared.email(),
                        declared.phone(), declared.nit(), application.productId(),
                        plain(application.requestedAmount()), application.requestedTerm(), application.purpose(),
                        plain(application.monthlyIncome()), application.occupation(), privacyVersion)
                .map(Submission::delimited)
                .collect(Collectors.joining()));
    }

    // Los datos declarados no deben llegar a un registro.
    @Override
    public String toString() {
        return "Submission";
    }

    // Con la longitud delante, mover texto de un campo a otro cambia el resumen.
    private static String delimited(Object value) {
        return value == null ? "-;" : value.toString().length() + ":" + value + ";";
    }

    private static String plain(BigDecimal amount) {
        return amount.stripTrailingZeros().toPlainString();
    }
}
