package com.prestamos.applications.api;

import com.prestamos.applications.application.ApplicantDetails;
import com.prestamos.applications.domain.Applicant;
import com.prestamos.clients.domain.DocumentType;
import java.time.Instant;
import java.time.LocalDate;

/** Datos declarados en el portal, con su verificación y el cliente que podría ser la misma persona */
record ApplicantResponse(DocumentType documentType, String documentNumber, String firstName, String lastName,
                         LocalDate birthDate, String address, String email, String phone, String nit,
                         boolean verified, String verifiedBy, Instant verifiedAt, Long matchingClientId) {

    static ApplicantResponse from(ApplicantDetails details) {
        Applicant applicant = details.applicant();
        return new ApplicantResponse(applicant.documentType(), applicant.documentNumber(), applicant.firstName(),
                applicant.lastName(), applicant.birthDate(), applicant.address(), applicant.email(),
                applicant.phone(), applicant.nit(), applicant.verifiedBy() != null, details.verifiedBy(),
                applicant.verifiedAt(), details.matchingClientId());
    }
}
