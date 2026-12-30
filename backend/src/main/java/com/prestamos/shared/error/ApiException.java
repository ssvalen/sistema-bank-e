package com.prestamos.shared.error;

import java.util.List;

/** Error previsto de la API, con el código y el mensaje que recibe quien hizo la petición */
public class ApiException extends RuntimeException {

    private final ErrorCode code;
    private final transient List<FieldMessage> errors;

    public ApiException(ErrorCode code) {
        this(code, code.title());
    }

    public ApiException(ErrorCode code, String detail) {
        this(code, detail, List.of());
    }

    private ApiException(ErrorCode code, String detail, List<FieldMessage> errors) {
        super(detail);
        this.code = code;
        this.errors = errors;
    }

    public static ApiException invalidField(String field, String message) {
        return new ApiException(ErrorCode.VALIDATION_ERROR, ErrorCode.VALIDATION_ERROR.title(),
                List.of(new FieldMessage(field, message)));
    }

    public ErrorCode code() {
        return code;
    }

    public List<FieldMessage> errors() {
        return errors;
    }
}
