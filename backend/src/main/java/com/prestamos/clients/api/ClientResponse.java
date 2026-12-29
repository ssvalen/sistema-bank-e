package com.prestamos.clients.api;

import com.prestamos.clients.domain.Client;
import com.prestamos.clients.domain.DocumentType;
import java.time.LocalDate;

/** Cliente tal como lo recibe la interfaz, con la versión necesaria para editarlo */
record ClientResponse(long id, DocumentType documentType, String documentNumber, String firstName, String lastName,
                      LocalDate birthDate, String address, String email, String phone, String nit, int version) {

    static ClientResponse from(Client client) {
        return new ClientResponse(client.id(), client.documentType(), client.documentNumber(), client.firstName(),
                client.lastName(), client.birthDate(), client.address(), client.email(), client.phone(),
                client.nit(), client.version());
    }
}
