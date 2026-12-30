package com.prestamos.security;

import com.nimbusds.jose.RemoteKeySourceException;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSelector;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.ParseException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.function.LongSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Guarda las claves de firma de Keycloak y las descarga de nuevo cuando caducan o aparece una desconocida */
@Component
class SigningKeys implements JWKSource<SecurityContext> {

    private static final Logger log = LoggerFactory.getLogger(SigningKeys.class);
    private static final Duration LIFETIME = Duration.ofMinutes(5);
    // Limita las descargas que puede provocar quien inventa identificadores de clave.
    private static final Duration PAUSE = Duration.ofSeconds(1);

    private record Loaded(JWKSet keys, long at) {}

    private final IdentityClient identity;
    private final HttpRequest request;
    private final LongSupplier nanoTime;
    private volatile Loaded loaded;
    private CompletableFuture<JWKSet> download;
    private volatile long downloadEnd;

    @Autowired
    SigningKeys(IdentityClient identity,
            @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri}") URI uri) {
        this(identity, uri, System::nanoTime);
    }

    SigningKeys(IdentityClient identity, URI uri, LongSupplier nanoTime) {
        this.identity = identity;
        this.nanoTime = nanoTime;
        this.request = HttpRequest.newBuilder(uri).header("Accept", "application/json").build();
    }

    @Override
    public List<JWK> get(JWKSelector selector, SecurityContext context) throws RemoteKeySourceException {
        Loaded known = loaded;
        if (known != null && !elapsed(known.at(), LIFETIME)) {
            List<JWK> found = selector.select(known.keys());
            if (!found.isEmpty()) {
                return found;
            }
        }
        try {
            return selector.select(latest().join());
        } catch (CompletionException ex) {
            throw new RemoteKeySourceException("No se pudieron obtener las claves de firma", ex);
        }
    }

    // Las peticiones simultáneas comparten la descarga, y durante la pausa también su resultado.
    private synchronized CompletableFuture<JWKSet> latest() {
        if (download == null || download.isDone() && elapsed(downloadEnd, PAUSE)) {
            download = identity.send(request)
                    .thenApply(SigningKeys::parse)
                    .whenComplete((keys, error) -> {
                        downloadEnd = nanoTime.getAsLong();
                        if (error == null) {
                            loaded = new Loaded(keys, downloadEnd);
                        } else {
                            log.warn("Descarga de claves fallida: {}", IdentityClient.reason(error));
                        }
                    });
        }
        return download;
    }

    private static JWKSet parse(HttpResponse<String> response) {
        if (response.statusCode() != 200) {
            throw new IllegalStateException("status " + response.statusCode());
        }
        try {
            return JWKSet.parse(response.body());
        } catch (ParseException ex) {
            throw new IllegalStateException("claves no válidas", ex);
        }
    }

    private boolean elapsed(long since, Duration duration) {
        return nanoTime.getAsLong() - since >= duration.toNanos();
    }
}
