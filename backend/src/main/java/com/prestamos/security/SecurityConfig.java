package com.prestamos.security;

import static com.prestamos.security.Role.CASHIER;
import static com.prestamos.security.Role.OFFICER;
import static com.prestamos.security.Role.SUPERVISOR;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import jakarta.servlet.DispatcherType;
import java.util.Arrays;
import java.util.Objects;
import org.springframework.boot.security.oauth2.server.resource.autoconfigure.servlet.JwkSetUriJwtDecoderBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;

/** Define las rutas públicas y los roles de las demás según el contrato, y deniega todo lo que no está aquí */
@Configuration
@Import({SecurityProblemWriter.class, IdentityClient.class, SessionIntrospection.class, SigningKeys.class})
public class SecurityConfig {

    private static final String API = "/api/v1";

    // Aparte de la API: sin sesión, y sin leer un token aunque llegue.
    @Bean
    @Order(1)
    SecurityFilterChain publicPortal(HttpSecurity http) throws Exception {
        PathPatternRequestMatcher.Builder path = PathPatternRequestMatcher.withDefaults();
        return http
                .securityMatcher(new OrRequestMatcher(
                        path.matcher(GET, API + "/public/info"),
                        path.matcher(GET, API + "/public/products"),
                        path.matcher(POST, API + "/public/applications"),
                        path.matcher(POST, API + "/public/applications/status")))
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requests -> requests.anyRequest().permitAll())
                .build();
    }

    @Bean
    SecurityFilterChain api(HttpSecurity http, SecurityProblemWriter problems, JwtDecoder decoder,
            SessionIntrospection sessions) throws Exception {
        return http
                // El token va en la cabecera Authorization, no en una cookie.
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(SecurityConfig::authorize)
                .oauth2ResourceServer(server -> server
                        .jwt(jwt -> jwt.authenticationManager(
                                new ActiveSessionAuthentication(decoder, sessions)))
                        .authenticationEntryPoint(problems)
                        .accessDeniedHandler(problems))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(problems)
                        .accessDeniedHandler(problems))
                .build();
    }

    // Se suma a los validadores de emisor, audiencia y vencimiento, que admiten un token sin exp.
    @Bean
    OAuth2TokenValidator<Jwt> requiredClaims() {
        return new DelegatingOAuth2TokenValidator<>(
                new JwtClaimValidator<>(JwtClaimNames.EXP, Objects::nonNull),
                new JwtClaimValidator<>(JwtClaimNames.SUB, Objects::nonNull));
    }

    @Bean
    JwkSetUriJwtDecoderBuilderCustomizer useSigningKeys(SigningKeys keys) {
        return decoder -> decoder.jwtProcessorCustomizer(processor -> processor.setJWSKeySelector(
                new JWSVerificationKeySelector<>(JWSAlgorithm.RS256, keys)));
    }

    private static void authorize(
            AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry requests) {
        requests.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(GET, "/actuator/health").permitAll();

        allow(requests, GET, "/me", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, GET, "/products", OFFICER, SUPERVISOR);
        allow(requests, GET, "/catalog/products", SUPERVISOR);
        allow(requests, POST, "/catalog/products", SUPERVISOR);
        allow(requests, PUT, "/catalog/products/{id}", SUPERVISOR);
        allow(requests, GET, "/staff/assignable", SUPERVISOR);

        allow(requests, GET, "/clients", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, POST, "/clients", OFFICER, SUPERVISOR);
        allow(requests, GET, "/clients/{id}", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, PUT, "/clients/{id}", OFFICER, SUPERVISOR);
        allow(requests, DELETE, "/clients/{id}", SUPERVISOR);
        allow(requests, GET, "/clients/{id}/deletion-preview", SUPERVISOR);

        allow(requests, GET, "/clients/{id}/applications", OFFICER, SUPERVISOR);
        allow(requests, POST, "/clients/{id}/applications", OFFICER, SUPERVISOR);
        allow(requests, GET, "/applications/inbox", OFFICER, SUPERVISOR);
        allow(requests, GET, "/applications/{id}", OFFICER, SUPERVISOR);
        allow(requests, GET, "/applications/{id}/assignments", OFFICER, SUPERVISOR);
        allow(requests, POST, "/applications/{id}/take", OFFICER, SUPERVISOR);
        allow(requests, POST, "/applications/{id}/reassign", SUPERVISOR);
        allow(requests, GET, "/applications/{id}/applicant", OFFICER, SUPERVISOR);
        allow(requests, POST, "/applications/{id}/verify", OFFICER, SUPERVISOR);
        allow(requests, POST, "/applications/{id}/approve", OFFICER, SUPERVISOR);
        allow(requests, POST, "/applications/{id}/reject", OFFICER, SUPERVISOR);

        allow(requests, GET, "/clients/{id}/loans", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, GET, "/loans/{id}", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, GET, "/loans/{id}/payments", OFFICER, CASHIER, SUPERVISOR);
        allow(requests, POST, "/loans/{id}/payments", CASHIER);
        allow(requests, POST, "/loans/{id}/payments/preview", CASHIER);
        allow(requests, POST, "/loans/{id}/payments/{paymentId}/reversal", SUPERVISOR);
        allow(requests, GET, "/loans/{id}/settlement", CASHIER);
        allow(requests, POST, "/loans/{id}/settlement", CASHIER);
        allow(requests, POST, "/loans/{id}/prepayments", CASHIER);
        allow(requests, POST, "/loans/{id}/prepayments/preview", CASHIER);

        requests.anyRequest().denyAll();
    }

    private static void allow(
            AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry requests,
            HttpMethod method, String path, Role... roles) {
        String[] authorities = Arrays.stream(roles).map(Role::authority).toArray(String[]::new);
        requests.requestMatchers(method, API + path).hasAnyAuthority(authorities);
    }
}
