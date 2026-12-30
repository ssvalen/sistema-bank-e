ALTER TABLE app_user ADD can_decide BIT NOT NULL CONSTRAINT df_app_user_can_decide DEFAULT 0;

ALTER TABLE loan_product ADD
    active BIT NOT NULL CONSTRAINT df_loan_product_active DEFAULT 1,
    version INT NOT NULL CONSTRAINT df_loan_product_version DEFAULT 0,
    updated_at DATETIME2 NULL,
    updated_by BIGINT NULL;

ALTER TABLE loan_application ADD
    annual_rate DECIMAL(9, 6) NULL,
    min_amount DECIMAL(19, 2) NULL,
    min_term INT NULL,
    max_term INT NULL,
    assigned_to BIGINT NULL,
    assigned_at DATETIME2 NULL;
GO

ALTER TABLE loan_product ADD
    CONSTRAINT uq_loan_product_name UNIQUE (name),
    CONSTRAINT fk_loan_product_updated_by FOREIGN KEY (updated_by) REFERENCES app_user (id),
    CONSTRAINT ck_loan_product_limits CHECK (min_amount >= 1 AND max_amount <= 10000000 AND max_term <= 360),
    CONSTRAINT ck_loan_product_version CHECK (version >= 0),
    CONSTRAINT ck_loan_product_update CHECK (
        (updated_at IS NULL AND updated_by IS NULL) OR (updated_at IS NOT NULL AND updated_by IS NOT NULL));

UPDATE a
SET annual_rate = p.annual_rate, min_amount = p.min_amount, min_term = p.min_term, max_term = p.max_term
FROM loan_application a
JOIN loan_product p ON p.id = a.product_id;

-- Sin valores por defecto: una solicitud que no copie sus condiciones debe fallar.
ALTER TABLE loan_application ALTER COLUMN annual_rate DECIMAL(9, 6) NOT NULL;
ALTER TABLE loan_application ALTER COLUMN min_amount DECIMAL(19, 2) NOT NULL;
ALTER TABLE loan_application ALTER COLUMN min_term INT NOT NULL;
ALTER TABLE loan_application ALTER COLUMN max_term INT NOT NULL;
GO

ALTER TABLE loan_application ADD
    CONSTRAINT fk_loan_application_assigned_to FOREIGN KEY (assigned_to) REFERENCES app_user (id),
    CONSTRAINT ck_loan_application_conditions CHECK (
        annual_rate > 0 AND annual_rate <= 1 AND min_amount > 0 AND min_term > 0 AND max_term >= min_term),
    CONSTRAINT ck_loan_application_assignment CHECK (
        (assigned_to IS NULL AND assigned_at IS NULL)
        OR (assigned_to IS NOT NULL AND assigned_at IS NOT NULL AND assigned_at >= created_at));

-- El buzón ordena por antigüedad, con todas las solicitudes o con las de un responsable.
CREATE INDEX ix_loan_application_inbox
    ON loan_application (status, created_at) INCLUDE (client_id, assigned_to);
CREATE INDEX ix_loan_application_assignee
    ON loan_application (status, assigned_to, created_at) INCLUDE (client_id);

CREATE TABLE application_assignment (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    application_id BIGINT NOT NULL,
    assigned_from BIGINT NULL,
    assigned_to BIGINT NOT NULL,
    reason NVARCHAR(500) NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    CONSTRAINT pk_application_assignment PRIMARY KEY (id),
    CONSTRAINT fk_application_assignment_application FOREIGN KEY (application_id) REFERENCES loan_application (id),
    CONSTRAINT fk_application_assignment_from FOREIGN KEY (assigned_from) REFERENCES app_user (id),
    CONSTRAINT fk_application_assignment_to FOREIGN KEY (assigned_to) REFERENCES app_user (id),
    CONSTRAINT fk_application_assignment_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT ck_application_assignment_change CHECK (assigned_from <> assigned_to),
    -- Solo quien toma para sí una solicitud sin responsable puede omitir el motivo.
    CONSTRAINT ck_application_assignment_reason CHECK (
        (reason IS NULL AND assigned_from IS NULL AND assigned_to = created_by)
        OR (reason IS NOT NULL AND LEN(TRIM(reason)) > 0))
);

CREATE INDEX ix_application_assignment_application ON application_assignment (application_id, created_at);

-- El usuario puede faltar si los scripts se ejecutan a mano sobre una base sin usuarios.
IF USER_ID(N'loans_app') IS NOT NULL
BEGIN
    GRANT INSERT, UPDATE ON loan_product TO loans_app;
    -- El historial no se edita; solo se borra al eliminar físicamente al cliente.
    GRANT INSERT, DELETE ON application_assignment TO loans_app;
END;
