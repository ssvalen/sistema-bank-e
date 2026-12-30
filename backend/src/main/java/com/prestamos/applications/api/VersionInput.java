package com.prestamos.applications.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Versión de la solicitud que ve quien la toma, para detectar cambios de otra persona */
record VersionInput(@NotNull @Min(0) Integer version) {}
