package com.prestamos.applications.persistence;

import com.prestamos.applications.domain.LoanProduct;
import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

/** Consulta los productos disponibles, sin permitir modificarlos */
public interface ProductRepository extends Repository<LoanProduct, Long> {

    Optional<LoanProduct> findById(long id);

    List<LoanProduct> findAllByOrderById();
}
