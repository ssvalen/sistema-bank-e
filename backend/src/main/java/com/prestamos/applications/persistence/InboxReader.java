package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.LoanApplication;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.util.List;
import org.springframework.stereotype.Repository;

/** Lee las solicitudes en proceso, de clientes activos o sin verificar, que cada persona puede ver en el buzón */
@Repository
public class InboxReader {

    // Las relaciones con otros módulos se resuelven aquí para paginar y ordenar en la base de datos.
    // Sin cliente, deletedAt también es nulo, por lo que solo se excluyen las de clientes dados de baja.
    private static final String VISIBLE = """
            FROM LoanApplication a
            LEFT JOIN Client c ON c.id = a.clientId
            LEFT JOIN Applicant d ON d.applicationId = a.id
            JOIN LoanProduct p ON p.id = a.productId
            LEFT JOIN AppUser u ON u.id = a.assignedTo
            WHERE a.status = IN_PROCESS AND c.deletedAt IS NULL
              AND ((:unassigned = TRUE AND a.assignedTo IS NULL)
                OR (:mine = TRUE AND a.assignedTo = :userId)
                OR (:others = TRUE AND a.assignedTo <> :userId))
            """;

    private final EntityManager entities;

    InboxReader(EntityManager entities) {
        this.entities = entities;
    }

    /** Solicitud con el nombre de su cliente, o el declarado si no está verificada */
    public record Row(LoanApplication application, String clientName) {}

    /** Total de solicitudes visibles de un modelo, según tengan responsable */
    public record ProductCount(long productId, String name, long all, long unassigned, long mine) {}

    public List<Row> find(InboxFilter filter, long userId, boolean seesEveryone, int page, int size) {
        InboxView view = filter.assignment();
        String jpql = "SELECT new " + Row.class.getName() + "(a, CONCAT(" + InboxSort.FIRST_NAME + ", ' ', "
                + InboxSort.LAST_NAME + ")) " + VISIBLE
                + " AND (:productId IS NULL OR p.id = :productId) ORDER BY "
                + filter.sort().orderBy(filter.direction());
        return visibleTo(entities.createQuery(jpql, Row.class), userId,
                view == InboxView.ALL || view == InboxView.UNASSIGNED, view != InboxView.UNASSIGNED,
                seesEveryone && (view == InboxView.ALL || view == InboxView.ASSIGNED))
                .setParameter("productId", filter.productId())
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();
    }

    public List<ProductCount> countByProduct(long userId, boolean seesEveryone) {
        String jpql = "SELECT new " + ProductCount.class.getName() + """
                (p.id, p.name, COUNT(a.id), COUNT(CASE WHEN a.assignedTo IS NULL THEN 1 END),
                    COUNT(CASE WHEN a.assignedTo = :userId THEN 1 END))
                """ + VISIBLE + " GROUP BY p.id, p.name ORDER BY p.name";
        return visibleTo(entities.createQuery(jpql, ProductCount.class), userId, true, true, seesEveryone)
                .getResultList();
    }

    private static <T> TypedQuery<T> visibleTo(TypedQuery<T> query,
            long userId, boolean unassigned, boolean mine, boolean others) {
        return query.setParameter("userId", userId)
                .setParameter("unassigned", unassigned)
                .setParameter("mine", mine)
                .setParameter("others", others);
    }
}
