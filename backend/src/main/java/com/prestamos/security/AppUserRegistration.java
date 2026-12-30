package com.prestamos.security;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Crea el registro local del colaborador en su primer acceso y anota si puede decidir solicitudes */
@Component
class AppUserRegistration {

    private final AppUserRepository users;

    AppUserRegistration(AppUserRepository users) {
        this.users = users;
    }

    // Usa una transacción propia para que un fallo aquí no afecte a quien llama, ni al revés.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public long register(String keycloakSub, String displayName, boolean canDecide) {
        users.insertIfAbsent(keycloakSub, displayName, canDecide);
        return users.findByKeycloakSub(keycloakSub).orElseThrow().id();
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateCanDecide(long id, boolean canDecide) {
        users.updateCanDecide(id, canDecide);
    }
}
