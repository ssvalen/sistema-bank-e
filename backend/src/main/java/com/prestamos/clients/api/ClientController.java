package com.prestamos.clients.api;

import com.prestamos.clients.application.ClientService;
import com.prestamos.clients.application.DeletionOutcome;
import com.prestamos.clients.application.DeletionPreview;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.user.CurrentUser;
import com.prestamos.shared.web.PageQuery;
import com.prestamos.shared.web.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta, el alta, la edición y la eliminación de clientes */
@RestController
@RequestMapping("/api/v1/clients")
class ClientController {

    private static final Logger log = LoggerFactory.getLogger(ClientController.class);
    private static final Sort BY_NAME = Sort.by("lastName", "firstName", "id");

    private final ClientService clients;
    private final CurrentUser currentUser;

    ClientController(ClientService clients, CurrentUser currentUser) {
        this.clients = clients;
        this.currentUser = currentUser;
    }

    @GetMapping
    PageResponse<ClientResponse> search(@RequestParam(required = false) @Size(max = 100) String search,
            @Valid PageQuery page) {
        return PageResponse.from(clients.search(search, page.toPageable(BY_NAME)), ClientResponse::from);
    }

    @GetMapping("/{id}")
    ClientResponse get(@PathVariable long id) {
        return ClientResponse.from(clients.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ClientResponse create(@Valid @RequestBody ClientInput input) {
        return ClientResponse.from(clients.create(input, currentUser.id()));
    }

    @PutMapping("/{id}")
    ClientResponse update(@PathVariable long id, @Valid @RequestBody ClientUpdate input) {
        return ClientResponse.from(clients.update(id, input.version(), input));
    }

    @GetMapping("/{id}/deletion-preview")
    DeletionPreview previewDeletion(@PathVariable long id) {
        return clients.previewDeletion(id);
    }

    // Se registra aquí, con la transacción ya confirmada o revertida.
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        long userId = currentUser.id();
        try {
            DeletionOutcome outcome = clients.delete(id, userId);
            log.info("Eliminación de cliente: result={} user={} client={}", outcome, userId, id);
        } catch (RuntimeException ex) {
            log.warn("Eliminación de cliente: result={} user={} client={}",
                    ex instanceof ApiException api ? api.code() : "ERROR", userId, id);
            throw ex;
        }
    }
}
