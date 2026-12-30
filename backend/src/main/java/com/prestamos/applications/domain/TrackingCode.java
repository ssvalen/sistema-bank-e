package com.prestamos.applications.domain;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;

/** Código secreto con el que un visitante consulta su solicitud, del que solo se guarda el resumen */
public final class TrackingCode {

    // Base 32 de Crockford, sin I, L, O ni U para que no se confundan al copiarlo.
    private static final String ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    // 26 caracteres de 5 bits cubren los 128 bits exigidos.
    private static final int LENGTH = 26;
    private static final int GROUP = 4;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final String characters;

    private TrackingCode(String characters) {
        this.characters = characters;
    }

    public static TrackingCode generate() {
        StringBuilder code = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return new TrackingCode(code.toString());
    }

    /** Admite espacios, guiones, minúsculas y las letras que Crockford lee como 0 y 1. */
    public static TrackingCode parse(String text) {
        return new TrackingCode(text.replaceAll("[\\s\\-]", "").toUpperCase(Locale.ROOT)
                .replace('O', '0').replace('I', '1').replace('L', '1'));
    }

    /** Código en grupos de cuatro caracteres, para mostrarlo una sola vez. */
    public String formatted() {
        return characters.replaceAll("(.{" + GROUP + "})(?=.)", "$1-");
    }

    public String hash() {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(characters.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
