package com.prestamos.security;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Registro local de un colaborador, vinculado a Keycloak por el identificador del token y nunca por su nombre */
@Entity
@Table(name = "app_user")
class AppUser {

    static final int DISPLAY_NAME_LENGTH = 100;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String keycloakSub;

    private String displayName;

    private boolean canDecide;

    protected AppUser() {}

    long id() {
        return id;
    }

    String displayName() {
        return displayName;
    }

    boolean canDecide() {
        return canDecide;
    }
}
