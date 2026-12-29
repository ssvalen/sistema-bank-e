package com.prestamos.clients.api;

import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.error.Problems;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Interbloqueos que persisten tras los reintentos. */
@RestControllerAdvice(basePackages = {"com.prestamos.clients", "com.prestamos.applications"})
@Order(Ordered.HIGHEST_PRECEDENCE)
class LockFailureHandler {

    @ExceptionHandler
    ResponseEntity<ProblemDetail> handle(PessimisticLockingFailureException ex) {
        return ResponseEntity.status(ErrorCode.VERSION_CONFLICT.status())
                .body(Problems.of(ErrorCode.VERSION_CONFLICT));
    }
}
