package com.prestamos.shared.error;

import com.prestamos.shared.persistence.RetryOnDeadlock.DeadlockVictim;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.firewall.RequestRejectedException;
import org.springframework.validation.Errors;
import org.springframework.validation.FieldError;
import org.springframework.validation.ObjectError;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.ServletRequestBindingException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.exc.UnrecognizedPropertyException;

/** Traduce las excepciones de los controladores a errores uniformes en español, sin revelar detalles internos */
@RestControllerAdvice
class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private static final String INVALID_VALUE = "Valor no válido";
    private static final String REQUIRED = "Es obligatorio";

    @ExceptionHandler
    ResponseEntity<ProblemDetail> handleApi(ApiException ex) {
        return ResponseEntity.status(ex.code().status())
                .body(Problems.of(ex.code(), ex.getMessage(), ex.errors()));
    }

    // La interfaz trata como resultado desconocido cualquier 5xx sin un código propio.
    @ExceptionHandler
    ResponseEntity<ProblemDetail> handleOutcomeUnknown(OutcomeUnknownException ex) {
        ProblemDetail problem = Problems.of(ErrorCode.INTERNAL_ERROR, ex.getMessage(), List.of());
        problem.setStatus(HttpStatus.SERVICE_UNAVAILABLE);
        problem.setTitle("No se pudo confirmar el resultado");
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(problem);
    }

    @ExceptionHandler
    ResponseEntity<ProblemDetail> handleOptimisticLock(OptimisticLockingFailureException ex) {
        return ResponseEntity.status(ErrorCode.VERSION_CONFLICT.status())
                .body(Problems.of(ErrorCode.VERSION_CONFLICT));
    }

    // Spring Security debe recibirlas para responder 401 o 403.
    @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
    void rethrowSecurity(RuntimeException ex) {
        throw ex;
    }

    // El cortafuegos de Spring Security y Tomcat revisan los parámetros al leerlos, ya en el controlador.
    @ExceptionHandler({RequestRejectedException.class, InvalidParameterException.class})
    ResponseEntity<ProblemDetail> handleInvalidParameters() {
        return ResponseEntity.badRequest().body(Problems.of(ErrorCode.VALIDATION_ERROR));
    }

    @ExceptionHandler
    ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        // Interbloqueo que persiste tras los reintentos.
        if (DeadlockVictim.isCauseOf(ex)) {
            return ResponseEntity.status(ErrorCode.VERSION_CONFLICT.status())
                    .body(Problems.of(ErrorCode.VERSION_CONFLICT));
        }
        logSafely(ex);
        return ResponseEntity.internalServerError().body(Problems.of(ErrorCode.INTERNAL_ERROR));
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return invalid(ex, fieldMessages(ex.getBindingResult()), headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldMessage> errors = new ArrayList<>();
        for (ParameterValidationResult result : ex.getParameterValidationResults()) {
            if (result instanceof ParameterErrors bean) {
                errors.addAll(fieldMessages(bean));
            } else {
                for (MessageSourceResolvable error : result.getResolvableErrors()) {
                    errors.add(new FieldMessage(result.getMethodParameter().getParameterName(),
                            error.getDefaultMessage()));
                }
            }
        }
        return invalid(ex, errors, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldMessage> errors = List.of();
        if (ex.getCause() instanceof JacksonException cause && !cause.getPath().isEmpty()) {
            String message = cause instanceof UnrecognizedPropertyException ? "Campo no permitido" : INVALID_VALUE;
            errors = List.of(new FieldMessage(fieldPath(cause), message));
        }
        return invalid(ex, errors, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleMissingServletRequestParameter(MissingServletRequestParameterException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return invalid(ex, List.of(new FieldMessage(ex.getParameterName(), REQUIRED)), headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleServletRequestBindingException(ServletRequestBindingException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (ex instanceof MissingRequestHeaderException missing) {
            if ("Idempotency-Key".equalsIgnoreCase(missing.getHeaderName())) {
                return super.handleExceptionInternal(ex, Problems.of(ErrorCode.IDEMPOTENCY_KEY_REQUIRED),
                        headers, status, request);
            }
            return invalid(ex, List.of(new FieldMessage(missing.getHeaderName(), REQUIRED)),
                    headers, status, request);
        }
        return handleExceptionInternal(ex, null, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (status.is4xxClientError() && ex instanceof MethodArgumentTypeMismatchException mismatch) {
            return invalid(ex, List.of(new FieldMessage(mismatch.getName(), INVALID_VALUE)),
                    headers, status, request);
        }
        return handleExceptionInternal(ex, null, headers, status, request);
    }

    // Los mensajes de Spring están en inglés y pueden describir detalles internos.
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (status.is5xxServerError()) {
            logSafely(ex);
        }
        ProblemDetail problem = Problems.of(ErrorCode.forStatus(status));
        problem.setStatus(status.value());
        return super.handleExceptionInternal(ex, problem, headers, status, request);
    }

    private ResponseEntity<Object> invalid(Exception ex, List<FieldMessage> errors,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = Problems.of(ErrorCode.VALIDATION_ERROR,
                ErrorCode.VALIDATION_ERROR.title(), errors);
        return super.handleExceptionInternal(ex, problem, headers, status, request);
    }

    private static List<FieldMessage> fieldMessages(Errors errors) {
        return errors.getAllErrors().stream().map(GlobalExceptionHandler::fieldMessage).toList();
    }

    private static FieldMessage fieldMessage(ObjectError error) {
        if (error instanceof FieldError field) {
            return new FieldMessage(field.getField(),
                    field.isBindingFailure() ? INVALID_VALUE : field.getDefaultMessage());
        }
        return new FieldMessage(error.getObjectName(), error.getDefaultMessage());
    }

    private static String fieldPath(JacksonException ex) {
        return ex.getPath().stream()
                .map(ref -> ref.getPropertyName() != null ? ref.getPropertyName() : "[" + ref.getIndex() + "]")
                .collect(Collectors.joining("."))
                .replace(".[", "[");
    }

    // El mensaje de una excepción puede llevar datos personales, por eso solo se registran tipos y origen.
    private static void logSafely(Exception ex) {
        List<String> types = new ArrayList<>();
        String origin = "desconocido";
        for (Throwable t = ex; t != null && types.size() < 10; t = t.getCause()) {
            types.add(t.getClass().getName());
            for (StackTraceElement frame : t.getStackTrace()) {
                if (frame.getClassName().startsWith("com.prestamos.")) {
                    origin = frame.toString();
                    break;
                }
            }
        }
        log.error("Error no controlado: {} en {}", String.join(" <- ", types), origin);
    }
}
