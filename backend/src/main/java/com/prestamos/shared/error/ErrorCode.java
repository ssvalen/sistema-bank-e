package com.prestamos.shared.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

/** Catálogo de errores de la API, cada uno con su estado HTTP y su título en español */
public enum ErrorCode {
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "La petición no es válida"),
    IDEMPOTENCY_KEY_REQUIRED(HttpStatus.BAD_REQUEST, "Falta la cabecera Idempotency-Key"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Debe iniciar sesión"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "No tiene permiso para esta operación"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "El recurso no existe"),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Método no permitido"),
    NOT_ACCEPTABLE(HttpStatus.NOT_ACCEPTABLE, "Formato de respuesta no disponible"),
    DUPLICATE_DOCUMENT(HttpStatus.CONFLICT, "Ya existe un cliente con ese documento"),
    VERSION_CONFLICT(HttpStatus.CONFLICT, "Otro usuario modificó el registro"),
    CLIENT_HAS_BALANCE(HttpStatus.CONFLICT, "El cliente tiene saldo pendiente"),
    APPLICATION_ALREADY_DECIDED(HttpStatus.CONFLICT, "La solicitud ya fue decidida"),
    DUPLICATE_PRODUCT_NAME(HttpStatus.CONFLICT, "Ya existe un modelo con ese nombre"),
    APPLICATION_ALREADY_ASSIGNED(HttpStatus.CONFLICT, "La solicitud ya tiene responsable"),
    NOT_ASSIGNEE(HttpStatus.CONFLICT, "Solo puede decidir la solicitud quien la tiene asignada"),
    ALREADY_VERIFIED(HttpStatus.CONFLICT, "La solicitud ya está vinculada a un cliente"),
    PRIVACY_NOTICE_CHANGED(HttpStatus.CONFLICT, "El aviso de privacidad cambió. Léalo y acéptelo de nuevo"),
    IDEMPOTENCY_KEY_REUSED(HttpStatus.CONFLICT, "La clave de idempotencia ya se usó en otro pago"),
    PAYMENT_ALREADY_REVERSED(HttpStatus.CONFLICT, "El pago ya fue revertido"),
    NOT_LAST_PAYMENT(HttpStatus.CONFLICT, "Solo se puede revertir el último pago vigente"),
    SETTLEMENT_AMOUNT_CHANGED(HttpStatus.CONFLICT, "El importe para liquidar cambió"),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Tipo de contenido no admitido"),
    OUT_OF_PRODUCT_LIMITS(HttpStatus.UNPROCESSABLE_CONTENT, "Fuera de los límites del producto"),
    TOO_MANY_OPEN_APPLICATIONS(HttpStatus.UNPROCESSABLE_CONTENT, "El cliente tiene demasiadas solicitudes en proceso"),
    PRODUCT_INACTIVE(HttpStatus.UNPROCESSABLE_CONTENT, "El modelo está desactivado y no admite solicitudes nuevas"),
    APPLICANT_NOT_VERIFIED(HttpStatus.UNPROCESSABLE_CONTENT, "Verifique la identidad del solicitante antes de aprobar"),
    PAYMENT_EXCEEDS_MAXIMUM(HttpStatus.UNPROCESSABLE_CONTENT, "El pago supera el máximo aceptado"),
    LOAN_NOT_ACTIVE(HttpStatus.UNPROCESSABLE_CONTENT, "El préstamo no está activo"),
    SETTLEMENT_NOT_APPLICABLE(HttpStatus.UNPROCESSABLE_CONTENT, "No hay cuotas posteriores que liquidar"),
    PREPAYMENT_NOT_ALLOWED(HttpStatus.UNPROCESSABLE_CONTENT, "El préstamo no admite un abono a capital ahora"),
    PREPAYMENT_EXCEEDS_BALANCE(HttpStatus.UNPROCESSABLE_CONTENT, "El abono debe ser menor que el saldo pendiente"),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno del servidor"),
    PORTAL_FULL(HttpStatus.SERVICE_UNAVAILABLE, "Por ahora no se reciben más solicitudes. Intente más tarde"),
    IDENTITY_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "No se pudo comprobar la sesión. Intente de nuevo");

    private final HttpStatus status;
    private final String title;

    ErrorCode(HttpStatus status, String title) {
        this.status = status;
        this.title = title;
    }

    public HttpStatus status() {
        return status;
    }

    public String title() {
        return title;
    }

    static ErrorCode forStatus(HttpStatusCode status) {
        if (status.is5xxServerError()) {
            return INTERNAL_ERROR;
        }
        return switch (status.value()) {
            case 401 -> UNAUTHENTICATED;
            case 403 -> FORBIDDEN;
            case 404 -> NOT_FOUND;
            case 405 -> METHOD_NOT_ALLOWED;
            case 406 -> NOT_ACCEPTABLE;
            case 415 -> UNSUPPORTED_MEDIA_TYPE;
            default -> VALIDATION_ERROR;
        };
    }
}
