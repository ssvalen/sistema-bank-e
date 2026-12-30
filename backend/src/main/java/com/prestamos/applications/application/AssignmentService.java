package com.prestamos.applications.application;

import com.prestamos.applications.domain.ApplicationAssignment;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.persistence.ApplicationRepository;
import com.prestamos.applications.persistence.AssignmentRepository;
import com.prestamos.applications.persistence.InboxFilter;
import com.prestamos.applications.persistence.InboxReader;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import com.prestamos.shared.user.StaffDirectory;
import com.prestamos.shared.user.StaffMember;
import com.prestamos.shared.web.PageQuery;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reparte las solicitudes en proceso entre el personal y conserva quién las tuvo */
@Service
@RetryOnDeadlock
public class AssignmentService {

    private final ApplicationRepository applications;
    private final AssignmentRepository assignments;
    private final InboxReader inbox;
    private final ApplicationAccess access;
    private final ApplicationDescriber describer;
    private final StaffDirectory staff;
    private final Clock clock;

    AssignmentService(ApplicationRepository applications, AssignmentRepository assignments, InboxReader inbox,
            ApplicationAccess access, ApplicationDescriber describer, StaffDirectory staff, Clock clock) {
        this.applications = applications;
        this.assignments = assignments;
        this.inbox = inbox;
        this.access = access;
        this.describer = describer;
        this.staff = staff;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Inbox inbox(InboxFilter filter, PageQuery page, long userId, boolean seesEveryone) {
        List<InboxReader.ProductCount> visible = inbox.countByProduct(userId, seesEveryone);
        Inbox.Counts counts = counts(visible, filter.productId());
        long total = switch (filter.assignment()) {
            case ALL -> counts.all();
            case UNASSIGNED -> counts.unassigned();
            case ASSIGNED -> counts.assigned();
            case MINE -> counts.mine();
        };
        List<InboxReader.Row> rows = inbox.find(filter, userId, seesEveryone, page.page(), page.size());
        List<ApplicationDetails> details = describer.describe(
                rows.stream().map(InboxReader.Row::application).toList());
        List<Inbox.Item> items = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            items.add(new Inbox.Item(details.get(i), rows.get(i).clientName()));
        }
        return new Inbox(items, total, counts, visible.stream()
                .map(product -> new Inbox.ProductOption(product.productId(), product.name()))
                .toList());
    }

    @Transactional(readOnly = true)
    public List<AssignmentDetails> history(long id) {
        access.get(id);
        List<ApplicationAssignment> found = assignments.findByApplicationIdOrderByCreatedAtDescIdDesc(id);
        Map<Long, String> names = staff.displayNames(found.stream()
                .flatMap(change -> Stream.of(change.assignedFrom(), change.assignedTo(), change.createdBy()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        return found.stream()
                .map(change -> new AssignmentDetails(names.get(change.assignedFrom()), names.get(change.assignedTo()),
                        names.get(change.createdBy()), change.createdAt(), change.reason()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StaffMember> assignable() {
        return staff.assignable();
    }

    @Transactional
    public ApplicationDetails take(long id, int version, long userId) {
        LoanApplication application = access.lockInProcess(id);
        if (application.assignedTo() != null) {
            throw new ApiException(ErrorCode.APPLICATION_ALREADY_ASSIGNED);
        }
        ApplicationAccess.requireVersion(application, version);
        return assign(application, userId, null, userId);
    }

    @Transactional
    public ApplicationDetails reassign(long id, int version, long assigneeId, String reason, long userId) {
        LoanApplication application = access.lockInProcess(id);
        ApplicationAccess.requireVersion(application, version);
        if (application.isAssignedTo(assigneeId)) {
            throw ApiException.invalidField("assigneeId", "Ya es responsable de la solicitud");
        }
        if (!staff.canDecide(assigneeId)) {
            throw ApiException.invalidField("assigneeId", "No puede decidir solicitudes");
        }
        return assign(application, assigneeId, reason, userId);
    }

    private ApplicationDetails assign(LoanApplication application, long assigneeId, String reason, long userId) {
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        assignments.save(new ApplicationAssignment(application, assigneeId, reason, userId, now));
        application.assign(assigneeId, now);
        applications.flush();
        return describer.describe(application);
    }

    private static Inbox.Counts counts(List<InboxReader.ProductCount> visible, Long productId) {
        long all = 0;
        long unassigned = 0;
        long mine = 0;
        for (InboxReader.ProductCount product : visible) {
            if (productId == null || productId == product.productId()) {
                all += product.all();
                unassigned += product.unassigned();
                mine += product.mine();
            }
        }
        return new Inbox.Counts(all, unassigned, all - unassigned, mine);
    }
}
