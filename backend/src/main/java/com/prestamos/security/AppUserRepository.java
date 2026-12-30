package com.prestamos.security;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Acceso a los colaboradores registrados, con un alta que no se duplica ante accesos simultáneos */
interface AppUserRepository extends Repository<AppUser, Long> {

    Optional<AppUser> findById(long id);

    Optional<AppUser> findByKeycloakSub(String keycloakSub);

    List<AppUser> findByIdIn(Collection<Long> ids);

    List<AppUser> findByCanDecideTrueOrderByDisplayNameAscIdAsc();

    boolean existsByIdAndCanDecideTrue(long id);

    // El bloqueo evita que dos primeros accesos simultáneos choquen con la restricción única.
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO app_user (keycloak_sub, display_name, can_decide)
            SELECT :keycloakSub, :displayName, :canDecide
            WHERE NOT EXISTS (
                SELECT 1 FROM app_user WITH (UPDLOCK, HOLDLOCK) WHERE keycloak_sub = :keycloakSub)
            """)
    void insertIfAbsent(String keycloakSub, String displayName, boolean canDecide);

    @Modifying
    @Query("UPDATE AppUser u SET u.canDecide = :canDecide WHERE u.id = :id")
    void updateCanDecide(long id, boolean canDecide);
}
