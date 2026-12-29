package com.prestamos.clients.domain;

import java.time.LocalDate;

/** Datos editables de un cliente, comunes al alta y a la edición */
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
