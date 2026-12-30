package com.prestamos.security;

import java.util.Collection;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.security.core.GrantedAuthority;

/** Roles de los colaboradores, de los que depende cada permiso de la API */
enum Role {
    OFFICER, CASHIER, SUPERVISOR;

    String authority() {
        return "ROLE_" + name();
    }

    static List<Role> of(Collection<? extends GrantedAuthority> authorities) {
        return Stream.of(values())
                .filter(role -> authorities.stream().anyMatch(a -> role.authority().equals(a.getAuthority())))
                .toList();
    }
}
