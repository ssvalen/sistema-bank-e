package com.prestamos.payments.domain;

import com.prestamos.loans.domain.InstallmentState;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PaymentDistributor {

    /** Lanza PaymentExceedsMaximumException si el monto supera el máximo aceptado. */
    List<Allocation> distribute(List<InstallmentState> installments, BigDecimal amount, LocalDate today);
}
