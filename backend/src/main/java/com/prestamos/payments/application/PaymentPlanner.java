package com.prestamos.payments.application;

import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.BalanceCalculator;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.domain.PaymentDistributor;
import com.prestamos.payments.domain.PaymentExceedsMaximumException;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Validaciones y reparto comunes a la previsualización y al registro de un pago */
@Component
class PaymentPlanner {

    private final PaymentDistributor distributor;
    private final BalanceCalculator balances;

    PaymentPlanner(PaymentDistributor distributor, BalanceCalculator balances) {
        this.distributor = distributor;
        this.balances = balances;
    }

    PaymentPlan plan(PayableLoan loan, BigDecimal amount, LocalDate today) {
        if (!loan.active()) {
            throw new ApiException(ErrorCode.LOAN_NOT_ACTIVE);
        }
        List<Allocation> allocations = distribute(loan, amount, today);
        List<InstallmentState> after = apply(loan.installments(), allocations);
        return new PaymentPlan(balances.calculate(loan.installments(), today).maxPayable(), allocations, after,
                balances.calculate(after, today).principalBalance());
    }

    private List<Allocation> distribute(PayableLoan loan, BigDecimal amount, LocalDate today) {
        try {
            return distributor.distribute(loan.installments(), amount, today);
        } catch (PaymentExceedsMaximumException ex) {
            throw new ApiException(ErrorCode.PAYMENT_EXCEEDS_MAXIMUM,
                    String.format(Locale.US, "El máximo aceptado es Q%,.2f", ex.maximum()));
        }
    }

    private static List<InstallmentState> apply(List<InstallmentState> installments, List<Allocation> allocations) {
        Map<Integer, Allocation> byNumber = allocations.stream()
                .collect(Collectors.toMap(Allocation::installmentNumber, Function.identity()));
        return installments.stream().map(state -> {
            Allocation allocation = byNumber.get(state.number());
            return allocation == null ? state : new InstallmentState(state.number(), state.dueDate(),
                    state.principalDue(), state.interestDue(),
                    state.principalPaid().add(allocation.principal()),
                    state.interestPaid().add(allocation.interest()));
        }).toList();
    }
}
