package com.prestamos.clients.api;

import com.prestamos.clients.domain.ClientData;
import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Exige que el número de identificación cumpla el formato de su tipo de documento */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ValidDocument.Validator.class)
public @interface ValidDocument {

    String message() default "Valor no válido";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidDocument, ClientData> {

        @Override
        public boolean isValid(ClientData data, ConstraintValidatorContext context) {
            String number = data.documentNumber();
            if (data.documentType() == null || number == null || number.isBlank()) {
                return true;
            }
            return switch (data.documentType()) {
                case DPI -> number.matches("[0-9]{13}") || reject(context, "El DPI debe tener 13 dígitos");
                case PASSPORT -> number.matches("[0-9A-Za-z]{6,20}")
                        || reject(context, "El pasaporte debe tener de 6 a 20 letras o números");
            };
        }

        private static boolean reject(ConstraintValidatorContext context, String message) {
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate(message)
                    .addPropertyNode("documentNumber")
                    .addConstraintViolation();
            return false;
        }
    }
}
