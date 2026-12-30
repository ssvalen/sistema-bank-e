package com.prestamos.applications.application;

import com.prestamos.applications.domain.ApplicationStatus;
import com.prestamos.applications.domain.LoanApplication;
import com.prestamos.applications.domain.LoanProduct;
import com.prestamos.applications.persistence.ProductRepository;
import com.prestamos.loans.ApprovedLoan;
import com.prestamos.loans.ClientLoans;
import com.prestamos.shared.user.StaffDirectory;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** Completa las solicitudes con nombres y préstamos, con las mismas consultas para una que para muchas */
@Component
class ApplicationDescriber {

    private final ProductRepository products;
    private final StaffDirectory staff;
    private final ClientLoans loans;

    ApplicationDescriber(ProductRepository products, StaffDirectory staff, ClientLoans loans) {
        this.products = products;
        this.staff = staff;
        this.loans = loans;
    }

    ApplicationDetails describe(LoanApplication application) {
        return describe(List.of(application)).get(0);
    }

    List<ApplicationDetails> describe(List<LoanApplication> applications) {
        Map<Long, String> productNames = products.findByIdIn(
                        applications.stream().map(LoanApplication::productId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(LoanProduct::id, LoanProduct::name));
        Set<Long> people = applications.stream()
                .flatMap(application -> Stream.of(application.assignedTo(), application.decidedBy()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> names = staff.displayNames(people);
        Map<Long, ApprovedLoan> approved = loans.findApprovedLoans(applications.stream()
                .filter(application -> application.status() == ApplicationStatus.APPROVED)
                .map(LoanApplication::id)
                .toList());
        return applications.stream()
                .map(application -> new ApplicationDetails(application, productNames.get(application.productId()),
                        names.get(application.assignedTo()), names.get(application.decidedBy()),
                        approved.get(application.id())))
                .toList();
    }
}
