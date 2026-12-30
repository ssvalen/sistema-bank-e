package com.prestamos.applications.api;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Limita los montos de un modelo al rango aprobado */
@Digits(integer = 8, fraction = 2)
@DecimalMin("1.00")
@DecimalMax("10000000.00")
@ReportAsSingleViolation
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = {})
@interface ProductAmount {

    String message() default "Debe estar entre 1.00 y 10,000,000.00, con un máximo de 2 decimales";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
