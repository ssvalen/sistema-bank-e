package com.prestamos.security;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Crea el registro local del colaborador en su primer acceso */
@Component
class AppUserRegistration {

    private final AppUserRepository users;

    AppUserRegistration(AppUserRepository users) {
        this.users = users;
    }

    // Transacción propia: ni un fallo aquí ni una reversión de quien llama afectan al otro.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public long register(String keycloakSub, String displayName) {
        users.insertIfAbsent(keycloakSub, displayName);
        return users.findByKeycloakSub(keycloakSub).orElseThrow().id();
    }
}
