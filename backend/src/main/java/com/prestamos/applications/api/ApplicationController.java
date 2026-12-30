package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationDetails;
import com.prestamos.applications.application.ApplicationService;
import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.user.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.function.LongFunction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta, el registro, la aprobación y el rechazo de solicitudes */
@RestController
@RequestMapping("/api/v1")
class ApplicationController {

    private static final Logger log = LoggerFactory.getLogger(ApplicationController.class);

    private final ApplicationService applications;
    private final CurrentUser currentUser;

    ApplicationController(ApplicationService applications, CurrentUser currentUser) {
        this.applications = applications;
        this.currentUser = currentUser;
    }

    @GetMapping("/clients/{id}/applications")
    List<ApplicationResponse> list(@PathVariable long id, @RequestParam(required = false) ApplicationStatus status) {
        long userId = currentUser.id();
        return applications.list(id, status).stream()
                .map(details -> ApplicationResponse.from(details, userId))
                .toList();
    }

    @PostMapping("/clients/{id}/applications")
    @ResponseStatus(HttpStatus.CREATED)
    ApplicationResponse create(@PathVariable long id, @Valid @RequestBody ApplicationInput input) {
        long userId = currentUser.id();
        return ApplicationResponse.from(applications.create(input.forClient(id), userId), userId);
    }

    @GetMapping("/applications/{id}")
    ApplicationResponse get(@PathVariable long id) {
        return ApplicationResponse.from(applications.get(id), currentUser.id());
    }

    @PostMapping("/applications/{id}/approve")
    ApplicationResponse approve(@PathVariable long id, @Valid @RequestBody Approval input) {
        return decide("Aprobación", id, userId -> applications.approve(id, input.version(), input.approvedAmount(),
                input.approvedTerm(), input.comment(), userId));
    }

    @PostMapping("/applications/{id}/reject")
    ApplicationResponse reject(@PathVariable long id, @Valid @RequestBody Rejection input) {
        return decide("Rechazo", id, userId -> applications.reject(id, input.version(), input.reason(), userId));
    }

    // Se registra aquí, con la transacción ya confirmada o revertida.
    private ApplicationResponse decide(String event, long id, LongFunction<ApplicationDetails> decision) {
        long userId = currentUser.id();
        try {
            ApplicationResponse response = ApplicationResponse.from(decision.apply(userId), userId);
            log.info("{} de solicitud: result={} user={} application={} loan={}",
                    event, response.status(), userId, id, response.loanId());
            return response;
        } catch (RuntimeException ex) {
            log.warn("{} de solicitud: result={} user={} application={}",
                    event, ex instanceof ApiException api ? api.code() : "ERROR", userId, id);
            throw ex;
        }
    }
}
