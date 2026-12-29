package com.prestamos.payments.api;

import com.prestamos.payments.application.PaymentPreview;
import com.prestamos.payments.application.PaymentQueries;
import com.prestamos.payments.application.PaymentService;
import com.prestamos.payments.application.PaymentView;
import com.prestamos.shared.error.ApiException;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta, la previsualización y el registro de pagos, que exige una clave de idempotencia */
@RestController
@RequestMapping("/api/v1/loans/{id}/payments")
class PaymentController {

    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";
    // UUID.fromString admite grupos incompletos.
    private static final Pattern UUID_FORMAT =
            Pattern.compile("[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}");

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
    PaymentView register(@PathVariable long id, @RequestHeader(IDEMPOTENCY_KEY) String key,
            @Valid @RequestBody PaymentInput input) {
        if (!UUID_FORMAT.matcher(key).matches()) {
            throw ApiException.invalidField(IDEMPOTENCY_KEY, "Debe ser un UUID");
        }
        return payments.register(id, input.amount(), UUID.fromString(key));
    }

    @PostMapping("/preview")
    PaymentPreview preview(@PathVariable long id, @Valid @RequestBody PaymentInput input) {
        return queries.preview(id, input.amount());
    }
}
