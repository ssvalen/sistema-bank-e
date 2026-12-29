package com.prestamos.payments.application;

import com.prestamos.payments.domain.OldestFirstPaymentDistributor;
import com.prestamos.payments.domain.PaymentDistributor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class PaymentConfig {

    @Bean
    PaymentDistributor paymentDistributor() {
        return new OldestFirstPaymentDistributor();
    }
}
