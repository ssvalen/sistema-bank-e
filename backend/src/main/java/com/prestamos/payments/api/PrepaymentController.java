package com.prestamos.payments.api;

import com.prestamos.payments.application.PaymentQueries;
import com.prestamos.payments.application.PaymentService;
import com.prestamos.payments.application.PaymentView;
import com.prestamos.payments.application.PrepaymentPreview;
import com.prestamos.shared.web.IdempotencyKey;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la previsualización y el registro de abonos a capital */
@RestController
@RequestMapping("/api/v1/loans/{id}/prepayments")
class PrepaymentController {

    private final PaymentService payments;
    private final PaymentQueries queries;

    PrepaymentController(PaymentService payments, PaymentQueries queries) {
        this.payments = payments;
        this.queries = queries;
    }

    @PostMapping("/preview")
    PrepaymentPreview preview(@PathVariable long id, @Valid @RequestBody PaymentInput input) {
        return queries.previewPrepayment(id, input.amount());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PaymentView prepay(@PathVariable long id, @RequestHeader(IdempotencyKey.HEADER) String key,
            @Valid @RequestBody PaymentInput input) {
        return payments.prepay(id, input.amount(), IdempotencyKey.parse(key));
    }
}
