package com.prestamos.shared.web;

import java.math.BigDecimal;
import org.springframework.boot.jackson.JacksonComponent;
import tools.jackson.core.JsonGenerator;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ValueSerializer;

/** Escribe al menos dos decimales para que los importes salgan con dos y las tasas conserven su precisión */
@JacksonComponent
class DecimalSerializer extends ValueSerializer<BigDecimal> {

    @Override
    public void serialize(BigDecimal value, JsonGenerator gen, SerializationContext context) {
        BigDecimal exact = value.stripTrailingZeros();
        gen.writeNumber(exact.setScale(Math.max(2, exact.scale())));
    }
}
