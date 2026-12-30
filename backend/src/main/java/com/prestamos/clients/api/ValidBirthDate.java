package com.prestamos.clients.api;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.LocalDate;

/** Admite a una persona desde el día en que cumple 18 años, y si nació un 29 de febrero desde el 1 de marzo */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ValidBirthDate.Validator.class)
public @interface ValidBirthDate {

    String message() default "Debe ser mayor de 18 años";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidBirthDate, LocalDate> {

        private static final int ADULT_AGE = 18;
        private static final LocalDate EARLIEST = LocalDate.of(1900, 1, 1);

        @Override
        public boolean isValid(LocalDate birthDate, ConstraintValidatorContext context) {
            if (birthDate == null) {
                return true;
            }
            if (birthDate.isBefore(EARLIEST)) {
                context.disableDefaultConstraintViolation();
                context.buildConstraintViolationWithTemplate("Valor no válido").addConstraintViolation();
                return false;
            }
            LocalDate today = LocalDate.now(context.getClockProvider().getClock());
            return !birthDate.isAfter(today.minusYears(ADULT_AGE));
        }
    }
}
