package com.prestamos.security;

import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Acceso a los colaboradores registrados, con un alta que no se duplica ante accesos simultáneos */
interface AppUserRepository extends Repository<AppUser, Long> {

    Optional<AppUser> findById(long id);

    Optional<AppUser> findByKeycloakSub(String keycloakSub);

    // El bloqueo evita que dos primeros accesos simultáneos choquen con la restricción única.
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO app_user (keycloak_sub, display_name)
            SELECT :keycloakSub, :displayName
            WHERE NOT EXISTS (
                SELECT 1 FROM app_user WITH (UPDLOCK, HOLDLOCK) WHERE keycloak_sub = :keycloakSub)
            """)
    void insertIfAbsent(String keycloakSub, String displayName);
}
