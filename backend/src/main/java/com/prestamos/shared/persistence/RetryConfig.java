package com.prestamos.shared.persistence;

import org.springframework.context.annotation.Configuration;
import org.springframework.resilience.annotation.EnableResilientMethods;

/** Activa los reintentos declarados con anotaciones */
@Configuration
@EnableResilientMethods
class RetryConfig {}
