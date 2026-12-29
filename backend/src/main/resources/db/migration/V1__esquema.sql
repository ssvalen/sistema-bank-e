CREATE TABLE app_user (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    keycloak_sub VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    display_name NVARCHAR(100) NOT NULL,
    CONSTRAINT pk_app_user PRIMARY KEY (id),
    CONSTRAINT uq_app_user_keycloak_sub UNIQUE (keycloak_sub),
    CONSTRAINT ck_app_user_keycloak_sub CHECK (LEN(TRIM(keycloak_sub)) > 0),
    CONSTRAINT ck_app_user_display_name CHECK (LEN(TRIM(display_name)) > 0)
);

-- La búsqueda por nombre o identificación no distingue mayúsculas ni tildes.
CREATE TABLE client (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    document_type VARCHAR(10) NOT NULL,
    document_number VARCHAR(20) COLLATE Latin1_General_100_CI_AI NOT NULL,
    first_name NVARCHAR(100) COLLATE Latin1_General_100_CI_AI NOT NULL,
    last_name NVARCHAR(100) COLLATE Latin1_General_100_CI_AI NOT NULL,
    birth_date DATE NOT NULL,
    address NVARCHAR(250) NOT NULL,
    email NVARCHAR(254) NOT NULL,
    phone VARCHAR(16) NOT NULL,
    nit VARCHAR(15) NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    deleted_at DATETIME2 NULL,
    deleted_by BIGINT NULL,
    version INT NOT NULL,
    CONSTRAINT pk_client PRIMARY KEY (id),
    CONSTRAINT fk_client_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT fk_client_deleted_by FOREIGN KEY (deleted_by) REFERENCES app_user (id),
    CONSTRAINT ck_client_document CHECK (
        (document_type = 'DPI'
            AND LEN(document_number) = 13
            AND document_number COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9]%')
        OR (document_type = 'PASSPORT'
            AND LEN(document_number) BETWEEN 6 AND 20
            AND document_number COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9A-Za-z]%')),
    CONSTRAINT ck_client_first_name CHECK (LEN(TRIM(first_name)) > 0),
    CONSTRAINT ck_client_last_name CHECK (LEN(TRIM(last_name)) > 0),
    CONSTRAINT ck_client_birth_date CHECK (birth_date < CAST(created_at AS DATE)),
    CONSTRAINT ck_client_address CHECK (LEN(TRIM(address)) > 0),
    CONSTRAINT ck_client_email CHECK (email LIKE '_%@_%'),
    CONSTRAINT ck_client_phone CHECK (
        phone COLLATE Latin1_General_100_BIN2 NOT LIKE '%[^0-9+]%'
        AND phone NOT LIKE '_%+%'
        AND LEN(REPLACE(phone, '+', '')) BETWEEN 8 AND 15),
    CONSTRAINT ck_client_deletion CHECK (
        (deleted_at IS NULL AND deleted_by IS NULL)
        OR (deleted_at IS NOT NULL AND deleted_by IS NOT NULL AND deleted_at >= created_at)),
    CONSTRAINT ck_client_version CHECK (version >= 0)
);

CREATE UNIQUE INDEX uq_client_active_document
    ON client (document_type, document_number) WHERE deleted_at IS NULL;
CREATE INDEX ix_client_active_name
    ON client (last_name, first_name) WHERE deleted_at IS NULL;

CREATE TABLE loan_product (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    name NVARCHAR(100) NOT NULL,
    annual_rate DECIMAL(9, 6) NOT NULL,
    min_amount DECIMAL(19, 2) NOT NULL,
    max_amount DECIMAL(19, 2) NOT NULL,
    min_term INT NOT NULL,
    max_term INT NOT NULL,
    CONSTRAINT pk_loan_product PRIMARY KEY (id),
    CONSTRAINT ck_loan_product_name CHECK (LEN(TRIM(name)) > 0),
    CONSTRAINT ck_loan_product_annual_rate CHECK (annual_rate > 0 AND annual_rate <= 1),
    CONSTRAINT ck_loan_product_amounts CHECK (min_amount > 0 AND max_amount >= min_amount),
    CONSTRAINT ck_loan_product_terms CHECK (min_term > 0 AND max_term >= min_term)
);

CREATE TABLE loan_application (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    client_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    requested_amount DECIMAL(19, 2) NOT NULL,
    requested_term INT NOT NULL,
    purpose NVARCHAR(250) NOT NULL,
    monthly_income DECIMAL(19, 2) NOT NULL,
    occupation NVARCHAR(100) NOT NULL,
    notes NVARCHAR(500) NULL,
    status VARCHAR(20) NOT NULL,
    decision_note NVARCHAR(500) NULL,
    decided_by BIGINT NULL,
    decided_at DATETIME2 NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    version INT NOT NULL,
    CONSTRAINT pk_loan_application PRIMARY KEY (id),
    CONSTRAINT fk_loan_application_client FOREIGN KEY (client_id) REFERENCES client (id),
    CONSTRAINT fk_loan_application_product FOREIGN KEY (product_id) REFERENCES loan_product (id),
    CONSTRAINT fk_loan_application_decided_by FOREIGN KEY (decided_by) REFERENCES app_user (id),
    CONSTRAINT fk_loan_application_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT ck_loan_application_requested_amount CHECK (requested_amount > 0),
    CONSTRAINT ck_loan_application_requested_term CHECK (requested_term > 0),
    CONSTRAINT ck_loan_application_purpose CHECK (LEN(TRIM(purpose)) > 0),
    CONSTRAINT ck_loan_application_monthly_income CHECK (monthly_income >= 0),
    CONSTRAINT ck_loan_application_occupation CHECK (LEN(TRIM(occupation)) > 0),
    CONSTRAINT ck_loan_application_status CHECK (status IN ('IN_PROCESS', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_loan_application_decision CHECK (
        (status = 'IN_PROCESS' AND decided_by IS NULL AND decided_at IS NULL AND decision_note IS NULL)
        OR (status = 'APPROVED' AND decided_by IS NOT NULL AND decided_at IS NOT NULL)
        OR (status = 'REJECTED' AND decided_by IS NOT NULL AND decided_at IS NOT NULL
            AND decision_note IS NOT NULL AND LEN(TRIM(decision_note)) > 0)),
    CONSTRAINT ck_loan_application_decided_at CHECK (decided_at >= created_at),
    CONSTRAINT ck_loan_application_version CHECK (version >= 0)
);

CREATE INDEX ix_loan_application_client_status ON loan_application (client_id, status);

CREATE TABLE loan (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    application_id BIGINT NOT NULL,
    principal DECIMAL(19, 2) NOT NULL,
    annual_rate DECIMAL(9, 6) NOT NULL,
    term_months INT NOT NULL,
    disbursement_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    CONSTRAINT pk_loan PRIMARY KEY (id),
    CONSTRAINT uq_loan_application UNIQUE (application_id),
    CONSTRAINT fk_loan_application FOREIGN KEY (application_id) REFERENCES loan_application (id),
    CONSTRAINT fk_loan_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT ck_loan_principal CHECK (principal > 0),
    CONSTRAINT ck_loan_annual_rate CHECK (annual_rate > 0 AND annual_rate <= 1),
    CONSTRAINT ck_loan_term_months CHECK (term_months > 0),
    CONSTRAINT ck_loan_status CHECK (status IN ('ACTIVE', 'PAID_OFF'))
);

CREATE INDEX ix_loan_status ON loan (status);

CREATE TABLE installment (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    loan_id BIGINT NOT NULL,
    number INT NOT NULL,
    due_date DATE NOT NULL,
    principal_due DECIMAL(19, 2) NOT NULL,
    interest_due DECIMAL(19, 2) NOT NULL,
    principal_paid DECIMAL(19, 2) NOT NULL,
    interest_paid DECIMAL(19, 2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    CONSTRAINT pk_installment PRIMARY KEY (id),
    CONSTRAINT uq_installment_loan_number UNIQUE (loan_id, number),
    CONSTRAINT fk_installment_loan FOREIGN KEY (loan_id) REFERENCES loan (id),
    CONSTRAINT ck_installment_number CHECK (number > 0),
    CONSTRAINT ck_installment_due CHECK (principal_due > 0 AND interest_due >= 0),
    CONSTRAINT ck_installment_paid CHECK (
        principal_paid BETWEEN 0 AND principal_due AND interest_paid BETWEEN 0 AND interest_due),
    -- Dentro de una cuota, el interés se cobra antes que el capital.
    CONSTRAINT ck_installment_interest_first CHECK (principal_paid = 0 OR interest_paid = interest_due),
    CONSTRAINT ck_installment_status CHECK (
        (status = 'PENDING' AND principal_paid + interest_paid = 0)
        OR (status = 'PARTIAL' AND principal_paid + interest_paid > 0
            AND principal_paid + interest_paid < principal_due + interest_due)
        OR (status = 'PAID' AND principal_paid + interest_paid = principal_due + interest_due))
);

CREATE TABLE payment (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    loan_id BIGINT NOT NULL,
    amount DECIMAL(19, 2) NOT NULL,
    received_by BIGINT NOT NULL,
    paid_at DATETIME2 NOT NULL,
    idempotency_key VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    request_hash CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    principal_balance_after DECIMAL(19, 2) NOT NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    CONSTRAINT pk_payment PRIMARY KEY (id),
    CONSTRAINT uq_payment_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT fk_payment_loan FOREIGN KEY (loan_id) REFERENCES loan (id),
    CONSTRAINT fk_payment_received_by FOREIGN KEY (received_by) REFERENCES app_user (id),
    CONSTRAINT fk_payment_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT ck_payment_amount CHECK (amount > 0),
    CONSTRAINT ck_payment_idempotency_key CHECK (LEN(TRIM(idempotency_key)) > 0),
    CONSTRAINT ck_payment_request_hash CHECK (request_hash NOT LIKE '%[^0-9a-f]%'),
    CONSTRAINT ck_payment_principal_balance_after CHECK (principal_balance_after >= 0)
);

CREATE INDEX ix_payment_loan ON payment (loan_id, paid_at);

CREATE TABLE payment_allocation (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    payment_id BIGINT NOT NULL,
    installment_id BIGINT NOT NULL,
    principal DECIMAL(19, 2) NOT NULL,
    interest DECIMAL(19, 2) NOT NULL,
    CONSTRAINT pk_payment_allocation PRIMARY KEY (id),
    CONSTRAINT uq_payment_allocation UNIQUE (payment_id, installment_id),
    CONSTRAINT fk_payment_allocation_payment FOREIGN KEY (payment_id) REFERENCES payment (id),
    CONSTRAINT fk_payment_allocation_installment FOREIGN KEY (installment_id) REFERENCES installment (id),
    CONSTRAINT ck_payment_allocation_amounts CHECK (principal >= 0 AND interest >= 0 AND principal + interest > 0)
);

CREATE INDEX ix_payment_allocation_installment ON payment_allocation (installment_id);
