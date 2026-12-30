package com.prestamos.payments.application;

import com.prestamos.payments.domain.OldestFirstPaymentDistributor;
import com.prestamos.payments.domain.PaymentDistributor;
import com.prestamos.payments.domain.PrepaymentCalculator;
import com.prestamos.payments.domain.SettlementCalculator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Conecta con Spring el reparto de pagos, que no depende de él */
@Configuration
class PaymentConfig {

    @Bean
    PaymentDistributor paymentDistributor() {
        return new OldestFirstPaymentDistributor();
    }

    @Bean
    PrepaymentCalculator prepaymentCalculator() {
        return new PrepaymentCalculator();
    }

    @Bean
    SettlementCalculator settlementCalculator() {
        return new SettlementCalculator();
    }
}
