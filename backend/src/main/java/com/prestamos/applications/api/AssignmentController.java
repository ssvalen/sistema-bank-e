package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationDetails;
import com.prestamos.applications.application.AssignmentDetails;
import com.prestamos.applications.application.AssignmentService;
import com.prestamos.applications.persistence.InboxFilter;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.user.CurrentUser;
import com.prestamos.shared.user.StaffMember;
import com.prestamos.shared.web.PageQuery;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.function.LongFunction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Atiende el buzón, el historial de responsables y el reparto de solicitudes */
@RestController
@RequestMapping("/api/v1")
class AssignmentController {

    private static final Logger log = LoggerFactory.getLogger(AssignmentController.class);

    private final AssignmentService assignments;
    private final CurrentUser currentUser;

    AssignmentController(AssignmentService assignments, CurrentUser currentUser) {
        this.assignments = assignments;
        this.currentUser = currentUser;
    }

    // Quien no es supervisor solo ve las que no tienen responsable y las suyas.
    @GetMapping("/applications/inbox")
    InboxPage inbox(InboxFilter filter, @Valid PageQuery page, HttpServletRequest request) {
        long userId = currentUser.id();
        boolean seesEveryone = request.isUserInRole("SUPERVISOR");
        return InboxPage.from(assignments.inbox(filter, page, userId, seesEveryone), page, userId);
    }

    @GetMapping("/applications/{id}/assignments")
    List<AssignmentDetails> history(@PathVariable long id) {
        return assignments.history(id);
    }

    @GetMapping("/staff/assignable")
    List<StaffMember> assignable() {
        return assignments.assignable();
    }

    @PostMapping("/applications/{id}/take")
    ApplicationResponse take(@PathVariable long id, @Valid @RequestBody VersionInput input) {
        return assign("Toma", id, userId -> assignments.take(id, input.version(), userId));
    }

    @PostMapping("/applications/{id}/reassign")
    ApplicationResponse reassign(@PathVariable long id, @Valid @RequestBody Reassignment input) {
        return assign("Reasignación", id, userId ->
                assignments.reassign(id, input.version(), input.assigneeId(), input.reason(), userId));
    }

    // Se registra aquí, con la transacción ya confirmada o revertida.
    private ApplicationResponse assign(String event, long id, LongFunction<ApplicationDetails> operation) {
        long userId = currentUser.id();
        try {
            ApplicationDetails details = operation.apply(userId);
            log.info("{} de solicitud: result=ASSIGNED user={} application={} assignee={}",
                    event, userId, id, details.application().assignedTo());
            return ApplicationResponse.from(details, userId);
        } catch (RuntimeException ex) {
            log.warn("{} de solicitud: result={} user={} application={}",
                    event, ex instanceof ApiException api ? api.code() : "ERROR", userId, id);
            throw ex;
        }
    }
}
