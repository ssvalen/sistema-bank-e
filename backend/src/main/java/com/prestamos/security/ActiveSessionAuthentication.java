package com.prestamos.security;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;

/** Acepta un token válido solo si su sesión sigue activa en Keycloak */
class ActiveSessionAuthentication implements AuthenticationManager {

    private final JwtAuthenticationProvider tokens;
    private final SessionIntrospection sessions;

    ActiveSessionAuthentication(JwtDecoder decoder, JwtAuthenticationConverter converter,
            SessionIntrospection sessions) {
        this.tokens = new JwtAuthenticationProvider(decoder);
        this.tokens.setJwtAuthenticationConverter(converter);
        this.sessions = sessions;
    }

    @Override
    public Authentication authenticate(Authentication request) {
        Authentication user = validate(request);
        if (!sessions.isActive(((BearerTokenAuthenticationToken) request).getToken())) {
            throw new InvalidBearerTokenException("La sesión terminó");
        }
        return user;
    }

    private Authentication validate(Authentication request) {
        try {
            return tokens.authenticate(request);
        } catch (AuthenticationServiceException ex) {
            // No se pudieron obtener las claves de firma.
            throw new IdentityUnavailableException(ex);
        }
    }
}
