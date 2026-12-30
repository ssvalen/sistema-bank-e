package com.prestamos.applications.api;

import com.prestamos.applications.domain.ProductData;
import com.prestamos.shared.web.SafeText;
import com.prestamos.shared.web.Texts;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Datos validados para editar, activar o desactivar un modelo, con la versión que detecta otros cambios */
record ProductUpdate(
        @NotBlank @Size(max = 100) @SafeText(requireLetterOrDigit = true) String name,
        @NotNull @AnnualRate BigDecimal annualRate,
        @NotNull @ProductAmount BigDecimal minAmount,
        @NotNull @ProductAmount BigDecimal maxAmount,
        @NotNull @Min(1) @Max(360) Integer minTerm,
        @NotNull @Min(1) @Max(360) Integer maxTerm,
        @NotNull Boolean active,
        @NotNull @Min(0) Integer version) implements ProductData {

    ProductUpdate {
        name = Texts.strip(name);
    }
}
