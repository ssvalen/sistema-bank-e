package com.prestamos.security;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

/** Convierte en permisos solo los roles del cliente loans-api e ignora los del Realm y de otros clientes */
class ClientRolesConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

    private static final String API_CLIENT = "loans-api";

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {
        if (jwt.getClaims().get("resource_access") instanceof Map<?, ?> access
                && access.get(API_CLIENT) instanceof Map<?, ?> client
                && client.get("roles") instanceof Collection<?> roles) {
            return Stream.of(Role.values())
                    .filter(role -> roles.contains(role.name()))
                    .<GrantedAuthority>map(role -> new SimpleGrantedAuthority(role.authority()))
                    .toList();
        }
        return List.of();
    }
}
