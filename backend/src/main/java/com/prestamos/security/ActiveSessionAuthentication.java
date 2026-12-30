package com.prestamos.security;

import java.util.List;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/** Acepta un token válido solo si su sesión sigue activa en Keycloak y con los roles que aún conserva */
class ActiveSessionAuthentication implements AuthenticationManager {

    private final JwtAuthenticationProvider tokens;
    private final SessionIntrospection sessions;

    ActiveSessionAuthentication(JwtDecoder decoder, SessionIntrospection sessions) {
        this.tokens = new JwtAuthenticationProvider(decoder);
        this.sessions = sessions;
    }

    @Override
    public Authentication authenticate(Authentication request) {
        Jwt jwt = validate(request);
        List<GrantedAuthority> current = sessions
                .currentAuthorities(((BearerTokenAuthenticationToken) request).getToken(), jwt.getSubject())
                .orElseThrow(() -> new InvalidBearerTokenException("La sesión terminó"));
        // Un rol retirado deja de servir en el acto y uno nuevo espera al siguiente token.
        List<GrantedAuthority> effective = ClientRoles.authorities(jwt.getClaims()).stream()
                .filter(current::contains)
                .toList();
        return new JwtAuthenticationToken(jwt, effective);
    }

    private Jwt validate(Authentication request) {
        try {
            return ((JwtAuthenticationToken) tokens.authenticate(request)).getToken();
        } catch (AuthenticationServiceException ex) {
            // No se pudieron obtener las claves de firma.
            throw new IdentityUnavailableException(ex);
        }
    }
}
