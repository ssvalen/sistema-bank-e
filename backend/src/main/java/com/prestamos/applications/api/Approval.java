package com.prestamos.applications.api;

import com.prestamos.clients.Texts;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

record Approval(
        @NotNull @Positive @Digits(integer = 17, fraction = 2) BigDecimal approvedAmount,
        @NotNull @Positive Integer approvedTerm,
        @Size(max = 500) String comment,
        @NotNull @Min(0) Integer version) {

    Approval {
        comment = Texts.stripToNull(comment);
    }
}
