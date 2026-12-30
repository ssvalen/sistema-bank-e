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

/** Limita la tasa de un modelo a una fracción anual que admite la base de datos */
@Digits(integer = 1, fraction = 6)
@DecimalMin(value = "0", inclusive = false)
@DecimalMax("1")
@ReportAsSingleViolation
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = {})
@interface AnnualRate {

    String message() default "Debe ser mayor que 0 y hasta 1, con un máximo de 6 decimales";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
