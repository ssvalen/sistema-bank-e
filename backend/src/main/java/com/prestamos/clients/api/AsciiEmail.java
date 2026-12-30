package com.prestamos.clients.api;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Limita el correo de un cliente a direcciones válidas escritas solo con caracteres ASCII */
@Email
@Pattern(regexp = "[ -~]*")
@ReportAsSingleViolation
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = {})
public @interface AsciiEmail {

    String message() default "Debe ser un correo válido, sin tildes, ñ ni caracteres especiales";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
