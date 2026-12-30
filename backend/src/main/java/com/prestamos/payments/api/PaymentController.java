package com.prestamos.payments.api;

import com.prestamos.payments.application.PaymentPreview;
import com.prestamos.payments.application.PaymentQueries;
import com.prestamos.payments.application.PaymentService;
import com.prestamos.payments.application.PaymentView;
import com.prestamos.shared.web.IdempotencyKey;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta, la previsualización, el registro y el reverso de pagos */
@RestController
@RequestMapping("/api/v1/loans/{id}/payments")
class PaymentController {

    private final PaymentService payments;
    private final PaymentQueries queries;

    PaymentController(PaymentService payments, PaymentQueries queries) {
        this.payments = payments;
        this.queries = queries;
    }

    @GetMapping
    List<PaymentView> findByLoan(@PathVariable long id) {
        return queries.findByLoan(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PaymentView register(@PathVariable long id, @RequestHeader(IdempotencyKey.HEADER) String key,
            @Valid @RequestBody PaymentInput input) {
        return payments.register(id, input.amount(), IdempotencyKey.parse(key));
    }

    @PostMapping("/preview")
    PaymentPreview preview(@PathVariable long id, @Valid @RequestBody PaymentInput input) {
        return queries.preview(id, input.amount());
    }

    @PostMapping("/{paymentId}/reversal")
    @ResponseStatus(HttpStatus.CREATED)
    PaymentView reverse(@PathVariable long id, @PathVariable long paymentId,
            @RequestHeader(IdempotencyKey.HEADER) String key, @Valid @RequestBody ReversalInput input) {
        return payments.reverse(id, paymentId, input.reason(), IdempotencyKey.parse(key));
    }
}
