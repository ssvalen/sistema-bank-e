package com.prestamos.security;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Pregunta a Keycloak en cada petición si la sesión del token sigue activa */
@Component
class SessionIntrospection {

    private static final Logger log = LoggerFactory.getLogger(SessionIntrospection.class);
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(1);
    private static final Duration TOTAL_TIMEOUT = Duration.ofSeconds(2);

    // Reutiliza las conexiones entre peticiones.
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(CONNECT_TIMEOUT)
            .build();
    private final JsonMapper json;
    private final URI uri;
    private final String clientSecret;

    SessionIntrospection(JsonMapper json, @Value("${app.introspection.uri}") URI uri,
            @Value("${app.introspection.client-secret}") String clientSecret) {
        this.json = json;
        this.uri = uri;
        this.clientSecret = clientSecret;
    }

    boolean isActive(String token) {
        HttpResponse<String> response = send(HttpRequest.newBuilder(uri)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(BodyPublishers.ofString("client_id=" + ClientRolesConverter.API_CLIENT
                        + "&client_secret=" + URLEncoder.encode(clientSecret, UTF_8)
                        + "&token=" + URLEncoder.encode(token, UTF_8)))
                .build());
        if (response.statusCode() != 200) {
            throw unavailable("status " + response.statusCode(), null);
        }
        JsonNode active = read(response.body()).path("active");
        if (!active.isBoolean()) {
            throw unavailable("respuesta no válida", null);
        }
        return active.booleanValue();
    }

    // El plazo incluye leer el cuerpo, que el plazo propio de HttpRequest no cubre.
    private HttpResponse<String> send(HttpRequest request) {
        CompletableFuture<HttpResponse<String>> response = http.sendAsync(request, BodyHandlers.ofString());
        try {
            return response.get(TOTAL_TIMEOUT.toMillis(), TimeUnit.MILLISECONDS);
        } catch (ExecutionException ex) {
            throw unavailable(ex.getCause().getClass().getSimpleName(), ex.getCause());
        } catch (TimeoutException ex) {
            throw unavailable("tiempo agotado", ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw unavailable("interrumpida", ex);
        } finally {
            response.cancel(true);
        }
    }

    private JsonNode read(String body) {
        try {
            return json.readTree(body);
        } catch (JacksonException ex) {
            // Sin la causa: su mensaje puede citar la respuesta.
            throw unavailable("respuesta no válida", null);
        }
    }

    private static IdentityUnavailableException unavailable(String reason, Throwable cause) {
        log.warn("Introspección fallida: {}", reason);
        return new IdentityUnavailableException(cause);
    }
}
