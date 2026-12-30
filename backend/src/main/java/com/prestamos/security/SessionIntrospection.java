package com.prestamos.security;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/** Pregunta a Keycloak en cada petición si la sesión del token sigue activa y qué roles conserva */
@Component
class SessionIntrospection {

    private static final Logger log = LoggerFactory.getLogger(SessionIntrospection.class);

    private final IdentityClient identity;
    private final JsonMapper json;
    private final URI uri;
    private final String clientSecret;

    SessionIntrospection(IdentityClient identity, JsonMapper json, @Value("${app.introspection.uri}") URI uri,
            @Value("${app.introspection.client-secret}") String clientSecret) {
        this.identity = identity;
        this.json = json;
        this.uri = uri;
        this.clientSecret = clientSecret;
    }

    /** Permisos vigentes del usuario, o vacío si la sesión terminó. */
    Optional<List<GrantedAuthority>> currentAuthorities(String token, String sub) {
        HttpResponse<String> response = send(HttpRequest.newBuilder(uri)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(BodyPublishers.ofString("client_id=" + ClientRoles.API_CLIENT
                        + "&client_secret=" + URLEncoder.encode(clientSecret, UTF_8)
                        + "&token=" + URLEncoder.encode(token, UTF_8)))
                .build());
        if (response.statusCode() != 200) {
            throw unavailable("status " + response.statusCode(), null);
        }
        if (!(read(response.body()) instanceof Map<?, ?> session)
                || !(session.get("active") instanceof Boolean active)) {
            throw unavailable("respuesta no válida", null);
        }
        if (!active) {
            return Optional.empty();
        }
        if (!sub.equals(session.get("sub"))) {
            throw unavailable("la respuesta es de otro usuario", null);
        }
        return Optional.of(ClientRoles.authorities(session));
    }

    private HttpResponse<String> send(HttpRequest request) {
        try {
            return identity.send(request).join();
        } catch (CompletionException ex) {
            throw unavailable(IdentityClient.reason(ex), ex);
        }
    }

    private Object read(String body) {
        try {
            return json.readValue(body, Object.class);
        } catch (JacksonException ex) {
            // Sin la causa, porque su mensaje puede citar la respuesta.
            throw unavailable("respuesta no válida", null);
        }
    }

    private static IdentityUnavailableException unavailable(String reason, Throwable cause) {
        log.warn("Introspección fallida: {}", reason);
        return new IdentityUnavailableException(cause);
    }
}
