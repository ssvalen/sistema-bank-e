package com.prestamos.applications.domain;

import com.prestamos.clients.domain.ClientData;
import com.prestamos.clients.domain.DocumentType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Datos que declaró un visitante en el portal, que no se corrigen, y quién verificó su identidad */
// loans_app solo tiene permiso para actualizar las columnas de verificación.
@Entity
@Table(name = "applicant")
public class Applicant implements ClientData {

    @Id
    private long applicationId;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(updatable = false)
    private String trackingHash;

    @Enumerated(EnumType.STRING)
    @Column(updatable = false)
    private DocumentType documentType;

    @Column(updatable = false)
    private String documentNumber;

    @Column(updatable = false)
    private String firstName;

    @Column(updatable = false)
    private String lastName;

    @Column(updatable = false)
    private LocalDate birthDate;

    @Column(updatable = false)
    private String address;

    @Column(updatable = false)
    private String email;

    @Column(updatable = false)
    private String phone;

    @Column(updatable = false)
    private String nit;

    private Long verifiedBy;

    private Instant verifiedAt;

    protected Applicant() {}

    public Applicant(long applicationId, String trackingHash, ClientData declared) {
        this.applicationId = applicationId;
        this.trackingHash = trackingHash;
        documentType = declared.documentType();
        documentNumber = declared.documentNumber();
        firstName = declared.firstName();
        lastName = declared.lastName();
        birthDate = declared.birthDate();
        address = declared.address();
        email = declared.email();
        phone = declared.phone();
        nit = declared.nit();
    }

    public void verify(long userId, Instant at) {
        verifiedBy = userId;
        verifiedAt = at;
    }

    public long applicationId() {
        return applicationId;
    }

    public Long verifiedBy() {
        return verifiedBy;
    }

    public Instant verifiedAt() {
        return verifiedAt;
    }

    @Override
    public DocumentType documentType() {
        return documentType;
    }

    @Override
    public String documentNumber() {
        return documentNumber;
    }

    @Override
    public String firstName() {
        return firstName;
    }

    @Override
    public String lastName() {
        return lastName;
    }

    @Override
    public LocalDate birthDate() {
        return birthDate;
    }

    @Override
    public String address() {
        return address;
    }

    @Override
    public String email() {
        return email;
    }

    @Override
    public String phone() {
        return phone;
    }

    @Override
    public String nit() {
        return nit;
    }
}
