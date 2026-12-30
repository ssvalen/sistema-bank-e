-- Autor de las solicitudes enviadas sin sesión. No coincide con ninguna cuenta de Keycloak, que usan UUID.
INSERT INTO app_user (keycloak_sub, display_name) VALUES ('system:public-portal', N'Portal público');

-- La columna no se puede modificar mientras dependan de ella la clave foránea y los índices.
ALTER TABLE loan_application DROP CONSTRAINT fk_loan_application_client;
DROP INDEX ix_loan_application_client_status ON loan_application;
DROP INDEX ix_loan_application_inbox ON loan_application;
DROP INDEX ix_loan_application_assignee ON loan_application;

ALTER TABLE loan_application ALTER COLUMN client_id BIGINT NULL;
GO

-- Sin cliente, la solicitud viene del portal y está sin verificar.
ALTER TABLE loan_application ADD
    CONSTRAINT fk_loan_application_client FOREIGN KEY (client_id) REFERENCES client (id),
    CONSTRAINT ck_loan_application_client CHECK (status <> 'APPROVED' OR client_id IS NOT NULL);

CREATE INDEX ix_loan_application_client_status ON loan_application (client_id, status);
CREATE INDEX ix_loan_application_inbox
    ON loan_application (status, created_at) INCLUDE (client_id, assigned_to);
CREATE INDEX ix_loan_application_assignee
    ON loan_application (status, assigned_to, created_at) INCLUDE (client_id);

-- Datos declarados en el portal, con las reglas y la intercalación de client. No crean ni modifican un cliente.
CREATE TABLE applicant (
    application_id BIGINT NOT NULL,
    tracking_hash CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    submission_hash CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    request_hash CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    privacy_version VARCHAR(20) NOT NULL,
    document_type VARCHAR(10) NOT NULL,
    document_number VARCHAR(20) COLLATE Latin1_General_100_CI_AI NOT NULL,
    first_name NVARCHAR(100) COLLATE Latin1_General_100_CI_AI NOT NULL,
    last_name NVARCHAR(100) COLLATE Latin1_General_100_CI_AI NOT NULL,
    birth_date DATE NOT NULL,
    address NVARCHAR(250) NOT NULL,
    email NVARCHAR(254) NOT NULL,
    phone VARCHAR(16) NOT NULL,
    nit VARCHAR(15) NULL,
    verified_by BIGINT NULL,
    verified_at DATETIME2 NULL,
    CONSTRAINT pk_applicant PRIMARY KEY (application_id),
    CONSTRAINT uq_applicant_tracking_hash UNIQUE (tracking_hash),
    CONSTRAINT uq_applicant_submission_hash UNIQUE (submission_hash),
    CONSTRAINT fk_applicant_application FOREIGN KEY (application_id) REFERENCES loan_application (id),
    CONSTRAINT fk_applicant_verified_by FOREIGN KEY (verified_by) REFERENCES app_user (id),
    CONSTRAINT ck_applicant_tracking_hash CHECK (tracking_hash NOT LIKE '%[^0-9a-f]%'),
    CONSTRAINT ck_applicant_submission_hash CHECK (submission_hash NOT LIKE '%[^0-9a-f]%'),
    CONSTRAINT ck_applicant_request_hash CHECK (request_hash NOT LIKE '%[^0-9a-f]%'),
    CONSTRAINT ck_applicant_privacy_version CHECK (LEN(TRIM(privacy_version)) > 0),
    CONSTRAINT ck_applicant_document CHECK (
        (document_type = 'DPI'
            AND LEN(document_number) = 13
            AND document_number COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9]%')
        OR (document_type = 'PASSPORT'
            AND LEN(document_number) BETWEEN 6 AND 20
            AND document_number COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9A-Za-z]%')),
    CONSTRAINT ck_applicant_first_name CHECK (LEN(TRIM(first_name)) > 0),
    CONSTRAINT ck_applicant_last_name CHECK (LEN(TRIM(last_name)) > 0),
    CONSTRAINT ck_applicant_birth_date CHECK (birth_date < CAST(SYSUTCDATETIME() AS DATE)),
    CONSTRAINT ck_applicant_address CHECK (LEN(TRIM(address)) > 0),
    CONSTRAINT ck_applicant_email CHECK (email LIKE '_%@_%'),
    CONSTRAINT ck_applicant_phone CHECK (
        phone COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9+]%'
        AND phone NOT LIKE '_%+%'
        AND LEN(REPLACE(phone, '+', '')) BETWEEN 8 AND 15),
    CONSTRAINT ck_applicant_verification CHECK (
        (verified_by IS NULL AND verified_at IS NULL) OR (verified_by IS NOT NULL AND verified_at IS NOT NULL))
);

-- El usuario puede faltar si los scripts se ejecutan a mano sobre una base sin usuarios.
IF USER_ID(N'loans_app') IS NOT NULL
BEGIN
    GRANT INSERT, DELETE ON applicant TO loans_app;
    -- Los datos declarados no se corrigen. Un envío repetido recibe otro código de seguimiento.
    GRANT UPDATE ON applicant (tracking_hash, verified_by, verified_at) TO loans_app;
END;
