package com.prestamos.clients.persistence;

import com.prestamos.clients.domain.Client;
import com.prestamos.clients.domain.DocumentType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Consulta, busca y bloquea clientes sin contar los que tienen baja lógica */
public interface ClientRepository extends JpaRepository<Client, Long> {

    boolean existsByIdAndDeletedAtIsNull(long id);

    Optional<Client> findByIdAndDeletedAtIsNull(long id);

    @Query("""
            SELECT c.id FROM Client c
            WHERE c.documentType = :type AND c.documentNumber = :number AND c.deletedAt IS NULL
            """)
    Optional<Long> findActiveId(DocumentType type, String number);

    // Devuelve solo el id porque la entidad se lee después del bloqueo, con su estado actual.
    @Query(nativeQuery = true, value = """
            SELECT id FROM client WITH (UPDLOCK, ROWLOCK) WHERE id = :id AND deleted_at IS NULL
            """)
    Optional<Long> lockActive(long id);

    @Query("""
            SELECT c FROM Client c
            WHERE c.deletedAt IS NULL
              AND (c.firstName LIKE :pattern ESCAPE '!'
                OR c.lastName LIKE :pattern ESCAPE '!'
                OR CONCAT(c.firstName, ' ', c.lastName) LIKE :pattern ESCAPE '!'
                OR c.documentNumber LIKE :pattern ESCAPE '!')
            """)
    Page<Client> search(String pattern, Pageable pageable);
}
