package com.prestamos.payments.application;

import java.math.BigDecimal;

/** Efecto de un abono a capital sobre el cronograma, sin guardar nada */
public record PrepaymentPreview(BigDecimal amount, ScheduleSituation before, ScheduleSituation after,
                                BigDecimal interestSaved) {}
