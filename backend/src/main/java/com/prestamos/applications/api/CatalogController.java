package com.prestamos.applications.api;

import com.prestamos.applications.application.CatalogService;
import com.prestamos.applications.application.ProductChange;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.user.CurrentUser;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import java.util.function.LongFunction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta, el alta y la edición de los modelos de préstamo */
@RestController
@RequestMapping("/api/v1/catalog/products")
class CatalogController {

    private static final Logger log = LoggerFactory.getLogger(CatalogController.class);

    private final CatalogService catalog;
    private final CurrentUser currentUser;

    CatalogController(CatalogService catalog, CurrentUser currentUser) {
        this.catalog = catalog;
        this.currentUser = currentUser;
    }

    @GetMapping
    List<CatalogProduct> list() {
        return catalog.all().stream().map(CatalogProduct::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CatalogProduct create(@Valid @RequestBody ProductInput input) {
        return change("Alta", null, userId -> catalog.create(input, userId));
    }

    @PutMapping("/{id}")
    CatalogProduct update(@PathVariable long id, @Valid @RequestBody ProductUpdate input) {
        return change("Edición", id,
                userId -> catalog.update(id, input.version(), input, input.active(), userId));
    }

    // Se registra aquí, con la transacción ya confirmada o revertida.
    private CatalogProduct change(String event, Long id, LongFunction<ProductChange> operation) {
        long userId = currentUser.id();
        try {
            ProductChange change = operation.apply(userId);
            LoanProduct product = change.product();
            log.info("{} de modelo: result=OK user={} product={} version={} before={} after={}",
                    event, userId, product.id(), product.version(), change.before(), product.terms());
            return CatalogProduct.from(product);
        } catch (RuntimeException ex) {
            log.warn("{} de modelo: result={} user={} product={}",
                    event, ex instanceof ApiException api ? api.code() : "ERROR", userId, id);
            throw ex;
        }
    }

    /** Modelo con su estado y la versión necesaria para editarlo */
    record CatalogProduct(long id, String name, BigDecimal annualRate, BigDecimal minAmount, BigDecimal maxAmount,
                          int minTerm, int maxTerm, boolean active, int version) {

        static CatalogProduct from(LoanProduct product) {
            return new CatalogProduct(product.id(), product.name(), product.annualRate(), product.minAmount(),
                    product.maxAmount(), product.minTerm(), product.maxTerm(), product.active(), product.version());
        }
    }
}
