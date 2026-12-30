package com.prestamos.applications.application;

import com.prestamos.applications.domain.Applicant;

/** Datos declarados con el nombre de quien los verificó y el cliente activo con el mismo documento */
public record ApplicantDetails(Applicant applicant, String verifiedBy, Long matchingClientId) {}
