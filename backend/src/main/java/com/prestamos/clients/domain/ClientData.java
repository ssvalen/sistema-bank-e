package com.prestamos.clients.domain;

import java.time.LocalDate;

/** Datos editables de un cliente. */
public interface ClientData {

    DocumentType documentType();

    String documentNumber();

    String firstName();

    String lastName();

    LocalDate birthDate();

    String address();

    String email();

    String phone();

    String nit();
}
