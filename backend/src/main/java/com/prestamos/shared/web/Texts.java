package com.prestamos.shared.web;

/** Limpia los textos recibidos para que un valor en apariencia vacío no pase por válido */
public final class Texts {

    private Texts() {}

    /** Quita de los extremos espacios, controles y caracteres invisibles, incluidos los que strip conserva. */
    public static String strip(String text) {
        if (text == null) {
            return null;
        }
        int start = 0;
        int end = text.length();
        while (start < end && isInvisible(text.charAt(start))) {
            start++;
        }
        while (end > start && isInvisible(text.charAt(end - 1))) {
            end--;
        }
        return text.substring(start, end);
    }

    public static String stripToNull(String text) {
        String stripped = strip(text);
        return stripped == null || stripped.isEmpty() ? null : stripped;
    }

    private static boolean isInvisible(char c) {
        return Character.isWhitespace(c) || Character.isSpaceChar(c) || Character.isISOControl(c)
                || Character.getType(c) == Character.FORMAT;
    }
}
