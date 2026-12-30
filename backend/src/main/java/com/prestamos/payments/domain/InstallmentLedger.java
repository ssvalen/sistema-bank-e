package com.prestamos.payments.domain;

import com.prestamos.loans.domain.Amounts;
import com.prestamos.loans.domain.InstallmentState;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Anota la distribución de un pago en las cuotas y la deshace al revertirlo */
public final class InstallmentLedger {

    private InstallmentLedger() {}

    public static List<InstallmentState> apply(List<InstallmentState> installments, List<Allocation> allocations) {
        Map<Integer, Allocation> byNumber = byNumber(allocations);
        return installments.stream().map(state -> {
            Allocation paid = byNumber.get(state.number());
            return paid == null ? state : new InstallmentState(state.number(), state.dueDate(),
                    state.principalDue(), state.interestDue(), state.principalPaid().add(paid.principal()),
                    state.interestPaid().add(paid.interest()), state.interestWaived());
        }).toList();
    }

    /**
     * Devuelve las cuotas al estado anterior al último pago vigente. Solo una liquidación condona interés
     * y después de ella no hay más pagos, así que todo lo condonado es suyo.
     */
    public static List<InstallmentState> revert(List<InstallmentState> installments, List<Allocation> allocations) {
        Map<Integer, Allocation> byNumber = byNumber(allocations);
        return installments.stream().map(state -> {
            Allocation paid = byNumber.getOrDefault(state.number(),
                    new Allocation(state.number(), Amounts.ZERO, Amounts.ZERO));
            return new InstallmentState(state.number(), state.dueDate(), state.principalDue(), state.interestDue(),
                    state.principalPaid().subtract(paid.principal()), state.interestPaid().subtract(paid.interest()));
        }).toList();
    }

    private static Map<Integer, Allocation> byNumber(List<Allocation> allocations) {
        return allocations.stream().collect(Collectors.toMap(Allocation::installmentNumber, Function.identity()));
    }
}
