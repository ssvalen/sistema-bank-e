package com.prestamos.applications.application;

import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.domain.ProductData;
import com.prestamos.applications.domain.ProductTerms;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import com.prestamos.shared.persistence.RetryOnDeadlock;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Mantiene los modelos de préstamo, cuyos cambios solo alcanzan a las solicitudes nuevas */
@Service
@RetryOnDeadlock
public class CatalogService {

    private static final String NAME_CONSTRAINT = "uq_loan_product_name";

    private final ProductRepository products;
    private final Clock clock;

    CatalogService(ProductRepository products, Clock clock) {
        this.products = products;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<LoanProduct> active() {
        return products.findByActiveTrueOrderById();
    }

    @Transactional(readOnly = true)
    public List<LoanProduct> all() {
        return products.findAllByOrderById();
    }

    @Transactional
    public ProductChange create(ProductData data, long userId) {
        requireOrderedLimits(data);
        return new ProductChange(null, save(new LoanProduct(data, userId, now())));
    }

    @Transactional
    public ProductChange update(long id, int version, ProductData data, boolean active, long userId) {
        requireOrderedLimits(data);
        products.lock(id).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        LoanProduct product = products.findById(id).orElseThrow();
        if (product.version() != version) {
            throw new ApiException(ErrorCode.VERSION_CONFLICT);
        }
        ProductTerms before = product.terms();
        product.update(data, active, userId, now());
        return new ProductChange(before, save(product));
    }

    private Instant now() {
        return clock.instant().truncatedTo(ChronoUnit.MILLIS);
    }

    private static void requireOrderedLimits(ProductData data) {
        if (data.minAmount().compareTo(data.maxAmount()) > 0) {
            throw ApiException.invalidField("minAmount", "No puede superar el monto máximo");
        }
        if (data.minTerm() > data.maxTerm()) {
            throw ApiException.invalidField("minTerm", "No puede superar el plazo máximo");
        }
    }

    private LoanProduct save(LoanProduct product) {
        try {
            return products.saveAndFlush(product);
        } catch (DataIntegrityViolationException ex) {
            String message = ex.getMostSpecificCause().getMessage();
            if (message != null && message.contains(NAME_CONSTRAINT)) {
                throw new ApiException(ErrorCode.DUPLICATE_PRODUCT_NAME);
            }
            throw ex;
        }
    }
}
