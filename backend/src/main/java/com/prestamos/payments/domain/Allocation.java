package com.prestamos.payments.domain;

import java.math.BigDecimal;

public record Allocation(int installmentNumber, BigDecimal interest, BigDecimal principal) {}
