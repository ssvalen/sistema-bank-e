package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicationService;
import com.prestamos.applications.domain.LoanProduct;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Ofrece los productos con los límites que debe respetar una solicitud */
@RestController
class ProductController {

    private final ApplicationService applications;

    ProductController(ApplicationService applications) {
        this.applications = applications;
    }

    @GetMapping("/api/v1/products")
    List<Product> list() {
        return applications.products().stream().map(Product::from).toList();
    }

    record Product(long id, String name, BigDecimal annualRate, BigDecimal minAmount, BigDecimal maxAmount,
                   int minTerm, int maxTerm) {

        static Product from(LoanProduct product) {
            return new Product(product.id(), product.name(), product.annualRate(), product.minAmount(),
                    product.maxAmount(), product.minTerm(), product.maxTerm());
        }
    }
}
