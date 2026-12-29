package com.prestamos.loans.application;

import com.prestamos.loans.domain.AmortizationCalculator;
import com.prestamos.loans.domain.BalanceCalculator;
import com.prestamos.loans.domain.FrenchAmortizationCalculator;
import com.prestamos.loans.domain.ScheduleBalanceCalculator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.resilience.annotation.EnableResilientMethods;

@Configuration
@EnableResilientMethods
class LoanConfig {

    @Bean
    AmortizationCalculator amortizationCalculator() {
        return new FrenchAmortizationCalculator();
    }

    @Bean
    BalanceCalculator balanceCalculator() {
        return new ScheduleBalanceCalculator();
    }
}
