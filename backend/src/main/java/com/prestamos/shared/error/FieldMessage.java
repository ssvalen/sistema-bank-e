package com.prestamos.shared.error;

/** Mensaje de validación asociado al campo que lo provoca */
public record FieldMessage(String field, String message) {}
