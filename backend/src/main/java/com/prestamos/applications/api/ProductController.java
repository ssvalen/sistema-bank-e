package com.prestamos.applications.api;

import com.prestamos.applications.application.CatalogService;
import com.prestamos.applications.domain.LoanProduct;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Ofrece los modelos activos con los límites que debe respetar una solicitud */
@RestController
class ProductController {

    private final CatalogService catalog;

    ProductController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/api/v1/products")
    List<Product> list() {
        return catalog.active().stream().map(Product::from).toList();
    }

    record Product(long id, String name, BigDecimal annualRate, BigDecimal minAmount, BigDecimal maxAmount,
                   int minTerm, int maxTerm) {

        static Product from(LoanProduct product) {
            return new Product(product.id(), product.name(), product.annualRate(), product.minAmount(),
                    product.maxAmount(), product.minTerm(), product.maxTerm());
        }
    }
}
