package com.prestamos.shared.error;

import java.util.List;
import org.springframework.http.ProblemDetail;

/** Construye el cuerpo de error común a toda la API */
public final class Problems {

    private Problems() {}

    public static ProblemDetail of(ErrorCode code) {
        return of(code, code.title(), List.of());
    }

    static ProblemDetail of(ErrorCode code, String detail, List<FieldMessage> errors) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(code.status(), detail);
        problem.setTitle(code.title());
        problem.setProperty("code", code.name());
        if (code == ErrorCode.VALIDATION_ERROR) {
            problem.setProperty("errors", errors);
        }
        return problem;
    }
}
