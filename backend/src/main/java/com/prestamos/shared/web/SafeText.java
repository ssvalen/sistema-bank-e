package com.prestamos.shared.web;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.Set;

/** Rechaza textos que se ven vacíos o llevan caracteres ocultos, que alteran la lectura o sin significado fijo */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SafeText.Validator.class)
public @interface SafeText {

    /** Admite saltos de línea y tabuladores. */
    boolean multiline() default false;

    /** Exige una letra o un número. Sin esto basta un signo visible. */
    boolean requireLetterOrDigit() default false;

    String message() default "Contiene caracteres invisibles o de control no permitidos";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    /** Revisa el texto carácter a carácter, incluidos los que ocupan dos unidades UTF-16 */
    class Validator implements ConstraintValidator<SafeText, String> {

        private static final int ZERO_WIDTH_NON_JOINER = 0x200C;
        private static final int ZERO_WIDTH_JOINER = 0x200D;
        // Se ven vacíos aunque Unicode los clasifica como letras o símbolos.
        private static final Set<Integer> BLANK = Set.of(0x115F, 0x1160, 0x2800, 0x3164, 0xFFA0, 0x1D159);

        private boolean multiline;
        private boolean requireLetterOrDigit;

        @Override
        public void initialize(SafeText constraint) {
            multiline = constraint.multiline();
            requireLetterOrDigit = constraint.requireLetterOrDigit();
        }

        @Override
        public boolean isValid(String text, ConstraintValidatorContext context) {
            if (text == null || text.isEmpty()) {
                return true;
            }
            if (!text.codePoints().allMatch(this::isAllowed)) {
                return false;
            }
            if (requireLetterOrDigit) {
                return text.codePoints().anyMatch(Character::isLetterOrDigit)
                        || reject(context, "Debe contener al menos una letra o un número");
            }
            return text.codePoints().anyMatch(Validator::isVisible)
                    || reject(context, "Debe contener texto visible");
        }

        private static boolean reject(ConstraintValidatorContext context, String message) {
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate(message).addConstraintViolation();
            return false;
        }

        private static boolean isVisible(int c) {
            return switch (Character.getType(c)) {
                case Character.CONTROL, Character.FORMAT, Character.SPACE_SEPARATOR, Character.NON_SPACING_MARK,
                        Character.ENCLOSING_MARK, Character.COMBINING_SPACING_MARK -> false;
                default -> true;
            };
        }

        private boolean isAllowed(int c) {
            return switch (Character.getType(c)) {
                case Character.CONTROL -> multiline && (c == '\n' || c == '\r' || c == '\t');
                // La escritura persa y las de la India necesitan estos dos.
                case Character.FORMAT -> c == ZERO_WIDTH_NON_JOINER || c == ZERO_WIDTH_JOINER;
                case Character.SURROGATE, Character.LINE_SEPARATOR, Character.PARAGRAPH_SEPARATOR,
                        Character.PRIVATE_USE, Character.UNASSIGNED -> false;
                default -> !BLANK.contains(c);
            };
        }
    }
}
