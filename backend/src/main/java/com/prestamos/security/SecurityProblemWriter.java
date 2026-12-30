package com.prestamos.security;

import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.error.Problems;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.json.ProblemDetailJacksonMixin;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Responde y registra los 401, los 403 y los 503 por no poder comprobar la sesión */
@Component
class SecurityProblemWriter implements AuthenticationEntryPoint, AccessDeniedHandler {

    private static final Logger log = LoggerFactory.getLogger(SecurityProblemWriter.class);

    private final JsonMapper json;

    SecurityProblemWriter(JsonMapper json) {
        this.json = json.rebuild().addMixIn(ProblemDetail.class, ProblemDetailJacksonMixin.class).build();
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException ex)
            throws IOException {
        if (ex instanceof IdentityUnavailableException) {
            write(request, response, ErrorCode.IDENTITY_UNAVAILABLE, "anonymous");
            return;
        }
        // Sin la descripción del error, que revela detalles de la validación.
        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
        write(request, response, ErrorCode.UNAUTHENTICATED, "anonymous");
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException ex)
            throws IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        write(request, response, ErrorCode.FORBIDDEN, authentication == null ? "anonymous" : authentication.getName());
    }

    private void write(HttpServletRequest request, HttpServletResponse response, ErrorCode code, String user)
            throws IOException {
        // Sin la consulta, que puede llevar nombres o documentos.
        log.warn("Acceso rechazado: result={} user={} method={} path={}",
                code, user, request.getMethod(), request.getRequestURI());
        response.setStatus(code.status().value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8);
        response.getOutputStream().write(json.writeValueAsBytes(Problems.of(code)));
    }
}
