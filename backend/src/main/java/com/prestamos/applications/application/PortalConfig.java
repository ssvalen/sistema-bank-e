package com.prestamos.applications.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

/** Carga al arrancar la configuración del portal y su aviso de privacidad */
@Configuration
@EnableConfigurationProperties(PortalSettings.class)
class PortalConfig {

    // Al cambiar el texto hay que cambiar su versión, que está en la primera línea del archivo.
    @Bean
    PrivacyNotice privacyNotice(@Value("classpath:portal/aviso-privacidad.txt") Resource file) {
        return PrivacyNotice.read(file);
    }
}
