package com.prestamos.payments.application;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/** Huella de cada operación, para que repetir una clave solo devuelva el resultado de la misma petición */
final class RequestHash {

    private RequestHash() {}

    // Sin la operación, porque ya hay pagos guardados con esta huella.
    static String payment(long loanId, BigDecimal amount) {
        return sha256(loanId + "|" + amount.toPlainString());
    }

    static String settlement(long loanId, BigDecimal amount) {
        return sha256("SETTLEMENT|" + loanId + "|" + amount.toPlainString());
    }

    static String prepayment(long loanId, BigDecimal amount) {
        return sha256("PRINCIPAL|" + loanId + "|" + amount.toPlainString());
    }

    static String reversal(long loanId, long paymentId, String reason) {
        return sha256("REVERSAL|" + loanId + "|" + paymentId + "|" + reason);
    }

    private static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
