package com.prestamos.security;

import com.prestamos.shared.user.CurrentUser;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/** Obtiene del token al colaborador actual y lo registra si es su primer acceso */
@Service
class AuthenticatedUser implements CurrentUser {

    private final AppUserRepository users;
    private final AppUserRegistration registration;

    AuthenticatedUser(AppUserRepository users, AppUserRegistration registration) {
        this.users = users;
        this.registration = registration;
    }

    @Override
    public long id() {
        if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token)
                || !StringUtils.hasText(token.getToken().getSubject())) {
            throw new AuthenticationCredentialsNotFoundException("Sin usuario autenticado");
        }
        Jwt jwt = token.getToken();
        return users.findByKeycloakSub(jwt.getSubject())
                .map(AppUser::id)
                .orElseGet(() -> registration.register(jwt.getSubject(), displayName(jwt)));
    }

    private static String displayName(Jwt jwt) {
        String name = jwt.getClaimAsString("name");
        if (!StringUtils.hasText(name)) {
            name = jwt.getClaimAsString("preferred_username");
        }
        if (!StringUtils.hasText(name)) {
            name = "Usuario sin nombre";
        }
        return name.length() <= AppUser.DISPLAY_NAME_LENGTH ? name : name.substring(0, AppUser.DISPLAY_NAME_LENGTH);
    }
}
