package com.prestamos.clients.application;

import com.prestamos.applications.ApplicationDeletion;
import com.prestamos.applications.ClientApplications;
import com.prestamos.clients.ClientDirectory;
import com.prestamos.clients.domain.Client;
import com.prestamos.clients.domain.ClientData;
import com.prestamos.clients.persistence.ClientRepository;
import com.prestamos.loans.ClientLoans;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.resilience.annotation.Retryable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Si SQL Server elige la operación como víctima de un interbloqueo, se repite la transacción completa. */
@Service
@Retryable(includes = PessimisticLockingFailureException.class, maxRetries = 4, delay = 50, jitter = 40)
public class ClientService {

    private static final String DOCUMENT_CONSTRAINT = "uq_client_active_document";

    private final ClientRepository clients;
    private final ClientDirectory directory;
    private final ClientApplications applications;
    private final ApplicationDeletion applicationDeletion;
    private final ClientLoans loans;
    private final Clock clock;

    ClientService(ClientRepository clients, ClientDirectory directory, ClientApplications applications,
            ApplicationDeletion applicationDeletion, ClientLoans loans, Clock clock) {
        this.clients = clients;
        this.directory = directory;
        this.applications = applications;
        this.applicationDeletion = applicationDeletion;
        this.loans = loans;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Page<Client> search(String text, Pageable pageable) {
        return clients.search(containsPattern(text), pageable);
    }

    @Transactional(readOnly = true)
    public Client get(long id) {
        return clients.findByIdAndDeletedAtIsNull(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    @Transactional
    public Client create(ClientData data, long userId) {
        return save(new Client(data, userId, now()));
    }

    @Transactional
    public Client update(long id, int version, ClientData data) {
        directory.lockActive(id);
        Client client = get(id);
        if (client.version() != version) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
        client.update(data);
        return save(client);
    }

    @Transactional(readOnly = true)
    public DeletionPreview previewDeletion(long id) {
        if (!directory.isActive(id)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        int loanCount = loans.countLoans(id);
        return new DeletionPreview(applications.findApplicationIds(id).size(), loanCount, outcome(id, loanCount));
    }

    @Transactional
    public DeletionOutcome delete(long id, long userId) {
        directory.lockActive(id);
        Client client = get(id);
        DeletionOutcome outcome = outcome(id, loans.countLoans(id));
        switch (outcome) {
            case PHYSICAL -> {
                applicationDeletion.deleteAll(id);
                clients.delete(client);
            }
            case LOGICAL -> client.markDeleted(userId, now());
            case BLOCKED -> throw new ApiException(ErrorCode.CLIENT_HAS_BALANCE,
                    "No se puede eliminar: el cliente tiene préstamos con saldo pendiente");
        }
        return outcome;
    }

    private DeletionOutcome outcome(long id, int loanCount) {
        if (loanCount == 0) {
            return DeletionOutcome.PHYSICAL;
        }
        return loans.hasOutstandingBalance(id) ? DeletionOutcome.BLOCKED : DeletionOutcome.LOGICAL;
    }

    private Client save(Client client) {
        try {
            return clients.saveAndFlush(client);
        } catch (DataIntegrityViolationException ex) {
            String message = ex.getMostSpecificCause().getMessage();
            if (message != null && message.contains(DOCUMENT_CONSTRAINT)) {
                throw new ApiException(ErrorCode.DUPLICATE_DOCUMENT);
            }
            throw ex;
        }
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }

    static String containsPattern(String text) {
        String literal = text == null ? "" : text.strip().replaceAll("[!%_\\[]", "!$0");
        return "%" + literal + "%";
    }
}
