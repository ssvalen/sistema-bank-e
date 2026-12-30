package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.LoanProduct;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Consulta y guarda los modelos de préstamo, que no se pueden borrar */
public interface ProductRepository extends Repository<LoanProduct, Long> {

    Optional<LoanProduct> findById(long id);

    List<LoanProduct> findByIdIn(Collection<Long> ids);

    List<LoanProduct> findAllByOrderById();

    List<LoanProduct> findByActiveTrueOrderById();

    // Devuelve solo el id porque la entidad se lee después del bloqueo, con su estado actual.
    @Query(nativeQuery = true, value = "SELECT id FROM loan_product WITH (UPDLOCK, ROWLOCK) WHERE id = :id")
    Optional<Long> lock(long id);

    LoanProduct saveAndFlush(LoanProduct product);
}
