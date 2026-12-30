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
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Datos que declaró un visitante en el portal, que no se corrigen, y quién verificó su identidad */
// loans_app solo tiene permiso para actualizar el código y las columnas de verificación.
// Solo se envía lo que cambia, para que un envío repetido y una verificación simultánea no se pisen.
@Entity
@DynamicUpdate
@Table(name = "applicant")
public class Applicant implements ClientData {

    @Id
    private long applicationId;

    @JdbcTypeCode(SqlTypes.CHAR)
    private String trackingHash;

    @Column(updatable = false)
    @JdbcTypeCode(SqlTypes.CHAR)
    private String submissionHash;

    @Column(updatable = false)
    @JdbcTypeCode(SqlTypes.CHAR)
    private String requestHash;

    @Column(updatable = false)
    private String privacyVersion;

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

    public Applicant(long applicationId, TrackingCode code, Submission submission) {
        ClientData declared = submission.declared();
        this.applicationId = applicationId;
        trackingHash = code.hash();
        submissionHash = submission.keyHash();
        requestHash = submission.contentHash();
        privacyVersion = submission.privacyVersion();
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

    public boolean isRepeatedBy(Submission submission) {
        return requestHash.equals(submission.contentHash());
    }

    /** El código anterior deja de servir. */
    public void replaceCode(TrackingCode code) {
        trackingHash = code.hash();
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
