package com.prestamos.loans.domain;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Calcula el cronograma con el método francés y deja el residuo del redondeo en la última cuota */
public final class FrenchAmortizationCalculator implements AmortizationCalculator {

    private static final MathContext PRECISION = MathContext.DECIMAL128;
    private static final int RATE_SCALE = 6;

    @Override
    public List<InstallmentPlan> schedule(BigDecimal principal, BigDecimal annualRate,
                                          int termMonths, LocalDate disbursementDate) {
        Amounts.requirePositive(principal);
        requireValidRate(annualRate);
        if (termMonths <= 0) {
            throw new IllegalArgumentException("El plazo debe ser mayor que cero");
        }
        Objects.requireNonNull(disbursementDate, "La fecha de desembolso es obligatoria");

        BigDecimal payment = payment(principal, annualRate, termMonths);
        BigDecimal balance = principal.setScale(Amounts.SCALE);
        List<InstallmentPlan> schedule = new ArrayList<>();
        for (int number = 1; number <= termMonths; number++) {
            BigDecimal interest = MonthlyInterest.of(balance, annualRate);
            boolean last = number == termMonths;
            BigDecimal principalDue = last ? balance : payment.subtract(interest);
            if (principalDue.signum() <= 0 || !last && principalDue.compareTo(balance) >= 0) {
                throw new IllegalArgumentException(
                        "El monto, la tasa y el plazo no permiten cuotas con capital positivo");
            }
            schedule.add(new InstallmentPlan(number, disbursementDate.plusMonths(number),
                    principalDue, interest));
            balance = balance.subtract(principalDue);
        }
        return List.copyOf(schedule);
    }

    private static BigDecimal payment(BigDecimal principal, BigDecimal annualRate, int termMonths) {
        BigDecimal monthlyRate = annualRate.divide(MonthlyInterest.MONTHS_PER_YEAR, PRECISION);
        BigDecimal growth = BigDecimal.ONE.add(monthlyRate).pow(termMonths, PRECISION);
        // Equivale a P * i / (1 - (1 + i)^-n) sin potencias negativas.
        return principal.multiply(monthlyRate).multiply(growth)
                .divide(growth.subtract(BigDecimal.ONE), PRECISION)
                .setScale(Amounts.SCALE, RoundingMode.HALF_UP);
    }

    private static void requireValidRate(BigDecimal annualRate) {
        if (annualRate == null || annualRate.signum() <= 0) {
            throw new IllegalArgumentException("La tasa anual debe ser mayor que cero");
        }
        if (annualRate.stripTrailingZeros().scale() > RATE_SCALE) {
            throw new IllegalArgumentException("La tasa anual admite como máximo seis decimales");
        }
    }
}
