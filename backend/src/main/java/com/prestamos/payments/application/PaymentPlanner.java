package com.prestamos.payments.application;

import com.prestamos.loans.PayableLoan;
import com.prestamos.loans.domain.BalanceCalculator;
import com.prestamos.loans.domain.InstallmentState;
import com.prestamos.payments.domain.Allocation;
import com.prestamos.payments.domain.InstallmentLedger;
import com.prestamos.payments.domain.PaymentDistributor;
import com.prestamos.payments.domain.PaymentExceedsMaximumException;
import com.prestamos.payments.domain.Prepayment;
import com.prestamos.payments.domain.PrepaymentCalculator;
import com.prestamos.payments.domain.PrepaymentExceedsBalanceException;
import com.prestamos.payments.domain.PrepaymentNotAllowedException;
import com.prestamos.payments.domain.Settlement;
import com.prestamos.payments.domain.SettlementCalculator;
import com.prestamos.shared.error.ApiException;
import com.prestamos.shared.error.ErrorCode;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/** Validaciones y reparto comunes a la consulta previa y al registro de un pago, un abono o una liquidación */
@Component
class PaymentPlanner {

    private final PaymentDistributor distributor;
    private final SettlementCalculator settlements;
    private final PrepaymentCalculator prepayments;
    private final BalanceCalculator balances;

    PaymentPlanner(PaymentDistributor distributor, SettlementCalculator settlements,
            PrepaymentCalculator prepayments, BalanceCalculator balances) {
        this.distributor = distributor;
        this.settlements = settlements;
        this.prepayments = prepayments;
        this.balances = balances;
    }

    PaymentPlan plan(PayableLoan loan, BigDecimal amount, LocalDate today) {
        requireActive(loan);
        List<Allocation> allocations = distribute(loan, amount, today);
        List<InstallmentState> after = InstallmentLedger.apply(loan.installments(), allocations);
        return new PaymentPlan(balances.calculate(loan.installments(), today).maxPayable(), allocations, after,
                principalBalance(after, today));
    }

    Settlement settle(PayableLoan loan, LocalDate today) {
        requireActive(loan);
        return settlements.calculate(loan.installments(), today)
                .orElseThrow(() -> new ApiException(ErrorCode.SETTLEMENT_NOT_APPLICABLE));
    }

    Settlement settle(PayableLoan loan, BigDecimal confirmed, LocalDate today) {
        Settlement settlement = settle(loan, today);
        if (confirmed.compareTo(settlement.amount()) != 0) {
            throw new ApiException(ErrorCode.SETTLEMENT_AMOUNT_CHANGED,
                    String.format(Locale.US, "El importe vigente para liquidar es Q%,.2f", settlement.amount()));
        }
        return settlement;
    }

    Prepayment prepay(PayableLoan loan, BigDecimal amount, LocalDate today) {
        requireActive(loan);
        try {
            return prepayments.calculate(loan.installments(), loan.annualRate(), amount, today);
        } catch (PrepaymentNotAllowedException ex) {
            throw new ApiException(ErrorCode.PREPAYMENT_NOT_ALLOWED, ex.getMessage());
        } catch (PrepaymentExceedsBalanceException ex) {
            throw new ApiException(ErrorCode.PREPAYMENT_EXCEEDS_BALANCE,
                    String.format(Locale.US, "El saldo pendiente es Q%,.2f", ex.balance()));
        }
    }

    BigDecimal principalBalance(List<InstallmentState> installments, LocalDate today) {
        return balances.calculate(installments, today).principalBalance();
    }

    private List<Allocation> distribute(PayableLoan loan, BigDecimal amount, LocalDate today) {
        try {
            return distributor.distribute(loan.installments(), amount, today);
        } catch (PaymentExceedsMaximumException ex) {
            throw new ApiException(ErrorCode.PAYMENT_EXCEEDS_MAXIMUM,
                    String.format(Locale.US, "El máximo aceptado es Q%,.2f", ex.maximum()));
        }
    }

    private static void requireActive(PayableLoan loan) {
        if (!loan.active()) {
            throw new ApiException(ErrorCode.LOAN_NOT_ACTIVE);
        }
    }
}
