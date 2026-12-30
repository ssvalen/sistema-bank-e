package com.prestamos.applications.application;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Carga al arrancar la configuración del portal */
@Configuration
@EnableConfigurationProperties(PortalSettings.class)
class PortalConfig {}
