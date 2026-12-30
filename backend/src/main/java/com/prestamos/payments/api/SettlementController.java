package com.prestamos.payments.api;

import com.prestamos.payments.application.PaymentQueries;
import com.prestamos.payments.application.PaymentService;
import com.prestamos.payments.application.PaymentView;
import com.prestamos.payments.application.SettlementQuote;
import com.prestamos.shared.web.IdempotencyKey;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta del importe para liquidar un préstamo y su cobro */
@RestController
@RequestMapping("/api/v1/loans/{id}/settlement")
class SettlementController {

    private final PaymentService payments;
    private final PaymentQueries queries;

    SettlementController(PaymentService payments, PaymentQueries queries) {
        this.payments = payments;
        this.queries = queries;
    }

    @GetMapping
    SettlementQuote quote(@PathVariable long id) {
        return queries.quoteSettlement(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PaymentView settle(@PathVariable long id, @RequestHeader(IdempotencyKey.HEADER) String key,
            @Valid @RequestBody PaymentInput input) {
        return payments.settle(id, input.amount(), IdempotencyKey.parse(key));
    }
}
