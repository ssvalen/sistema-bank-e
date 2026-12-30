package com.prestamos.shared.persistence;

import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Carga los datos de demostración después del esquema, solo si la configuración los activa */
@Configuration
@ConditionalOnBooleanProperty("app.demo-data")
class DemoDataConfig {

    // Usa un historial propio para que desactivar los datos de demostración no invalide las migraciones del esquema.
    @Bean
    FlywayMigrationStrategy schemaThenDemoData() {
        return flyway -> {
            flyway.migrate();
            Flyway.configure()
                    .configuration(flyway.getConfiguration())
                    .locations("classpath:db/demo")
                    .table("flyway_demo_history")
                    .baselineOnMigrate(true)
                    .baselineVersion("0")
                    .load()
                    .migrate();
        };
    }
}
