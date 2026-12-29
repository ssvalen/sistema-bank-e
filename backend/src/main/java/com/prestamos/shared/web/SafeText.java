package com.prestamos.shared.web;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Rechaza textos con caracteres que no se ven, alteran la lectura o no se pueden guardar fielmente */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SafeText.Validator.class)
public @interface SafeText {

    /** Admite saltos de línea y tabuladores. */
    boolean multiline() default false;

    String message() default "Contiene caracteres invisibles o de control no permitidos";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    /** Revisa el texto carácter a carácter, incluidos los que ocupan dos unidades UTF-16 */
    class Validator implements ConstraintValidator<SafeText, String> {

        private static final int ZERO_WIDTH_NON_JOINER = 0x200C;
        private static final int ZERO_WIDTH_JOINER = 0x200D;

        private boolean multiline;

        @Override
        public void initialize(SafeText constraint) {
            multiline = constraint.multiline();
        }

        @Override
        public boolean isValid(String text, ConstraintValidatorContext context) {
            return text == null || text.codePoints().allMatch(this::isAllowed);
        }

        private boolean isAllowed(int c) {
            return switch (Character.getType(c)) {
                case Character.CONTROL -> multiline && (c == '\n' || c == '\r' || c == '\t');
                // La escritura persa y las de la India necesitan estos dos.
                case Character.FORMAT -> c == ZERO_WIDTH_NON_JOINER || c == ZERO_WIDTH_JOINER;
                case Character.SURROGATE, Character.LINE_SEPARATOR, Character.PARAGRAPH_SEPARATOR -> false;
                default -> true;
            };
        }
    }
}
