package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;

/** Única definición de la cuota en curso y del máximo aceptado */
public final class PaymentWindow {

    private final List<PendingInstallment> installments;
    private final LocalDate today;

    private PaymentWindow(List<PendingInstallment> installments, LocalDate today) {
        this.installments = installments;
        this.today = today;
    }

    public static PaymentWindow of(List<InstallmentState> installments, LocalDate today) {
        Objects.requireNonNull(today, "La fecha de hoy es obligatoria");
        if (installments == null || installments.isEmpty()) {
            throw new IllegalArgumentException("El préstamo no tiene cuotas");
        }
        return new PaymentWindow(installments.stream()
                .map(PendingInstallment::from)
                .sorted(Comparator.comparing(PendingInstallment::dueDate)
                        .thenComparing(PendingInstallment::number))
                .toList(), today);
    }

    public List<PendingInstallment> installments() {
        return installments;
    }

    public List<PendingInstallment> overdue() {
        return installments.stream()
                .filter(i -> i.dueDate().isBefore(today) && !i.isPaid())
                .toList();
    }

    // Cuenta aunque esté pagada para que los pagos sucesivos no adelanten cuotas.
    public Optional<PendingInstallment> current() {
        return installments.stream().filter(i -> !i.dueDate().isBefore(today)).findFirst();
    }

    public List<PendingInstallment> payable() {
        return Stream.concat(overdue().stream(), current().stream().filter(i -> !i.isPaid())).toList();
    }

    /** Cuotas pendientes posteriores a la cuota en curso. */
    public List<PendingInstallment> later() {
        return installments.stream()
                .dropWhile(i -> i.dueDate().isBefore(today))
                .skip(1)
                .filter(i -> !i.isPaid())
                .toList();
    }

    public BigDecimal maximum() {
        return total(payable());
    }

    static BigDecimal total(List<PendingInstallment> installments) {
        return installments.stream().map(PendingInstallment::total).reduce(Amounts.ZERO, BigDecimal::add);
    }
}
