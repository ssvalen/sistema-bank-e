package com.prestamos.applications.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Cliente al que se vincula una solicitud del portal tras comprobar la identidad */
record Verification(@NotNull Long clientId, @NotNull @Min(0) Integer version) {}
