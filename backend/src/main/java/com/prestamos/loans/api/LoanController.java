package com.prestamos.loans.api;

import com.prestamos.loans.application.LoanDetail;
import com.prestamos.loans.application.LoanQueries;
import com.prestamos.loans.application.LoanSummary;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Atiende la consulta de los préstamos de un cliente y del detalle de cada uno */
@RestController
@RequestMapping("/api/v1")
class LoanController {

    private final LoanQueries loans;

    LoanController(LoanQueries loans) {
        this.loans = loans;
    }

    @GetMapping("/clients/{id}/loans")
    List<LoanSummary> findByClient(@PathVariable long id) {
        return loans.findByClient(id);
    }

    @GetMapping("/loans/{id}")
    LoanDetail find(@PathVariable long id) {
        return loans.find(id);
    }
}
