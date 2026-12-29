package com.prestamos.applications.api;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Limita un importe a los dígitos y decimales que admite la base de datos */
// DecimalMax cubre los exponentes con los que Digits se desborda, como 1E+2147483647.
@Digits(integer = 17, fraction = 2)
@DecimalMax("99999999999999999.99")
@ReportAsSingleViolation
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = {})
@interface Money {

    String message() default "Admite hasta 17 enteros y 2 decimales";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
