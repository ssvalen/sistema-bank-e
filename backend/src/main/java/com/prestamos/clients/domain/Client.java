package com.prestamos.clients.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDate;

/** Cliente del banco, que conserva su historial financiero cuando recibe la baja lógica */
@Entity
@Table(name = "client")
public class Client {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private DocumentType documentType;

    private String documentNumber;

    private String firstName;

    private String lastName;

    private LocalDate birthDate;

    private String address;

    private String email;

    private String phone;

    private String nit;

    private Instant createdAt;

    private long createdBy;

    private Instant deletedAt;

    private Long deletedBy;

    @Version
    private int version;

    protected Client() {}

    public Client(ClientData data, long createdBy, Instant createdAt) {
        update(data);
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public void update(ClientData data) {
        documentType = data.documentType();
        documentNumber = data.documentNumber();
        firstName = data.firstName();
        lastName = data.lastName();
        birthDate = data.birthDate();
        address = data.address();
        email = data.email();
        phone = data.phone();
        nit = data.nit();
    }

    public void markDeleted(long userId, Instant at) {
        deletedBy = userId;
        deletedAt = at;
    }

    public long id() {
        return id;
    }

    public DocumentType documentType() {
        return documentType;
    }

    public String documentNumber() {
        return documentNumber;
    }

    public String firstName() {
        return firstName;
    }

    public String lastName() {
        return lastName;
    }

    public LocalDate birthDate() {
        return birthDate;
    }

    public String address() {
        return address;
    }

    public String email() {
        return email;
    }

    public String phone() {
        return phone;
    }

    public String nit() {
        return nit;
    }

    public int version() {
        return version;
    }
}
