ALTER TABLE payment ADD kind VARCHAR(20) NOT NULL CONSTRAINT df_payment_kind DEFAULT 'REGULAR';

ALTER TABLE installment ADD interest_waived DECIMAL(19, 2) NOT NULL
    CONSTRAINT df_installment_interest_waived DEFAULT 0;

ALTER TABLE installment DROP CONSTRAINT
    ck_installment_paid, ck_installment_interest_first, ck_installment_status;
GO

-- Una liquidación siempre deja el capital en cero.
ALTER TABLE payment ADD
    CONSTRAINT ck_payment_kind CHECK (kind IN ('REGULAR', 'SETTLEMENT')),
    CONSTRAINT ck_payment_settlement CHECK (kind <> 'SETTLEMENT' OR principal_balance_after = 0);

-- Solo una cuota liquidada tiene interés condonado, y no le queda nada pendiente.
ALTER TABLE installment ADD
    CONSTRAINT ck_installment_paid CHECK (
        principal_paid BETWEEN 0 AND principal_due
        AND interest_paid >= 0
        AND interest_waived >= 0
        AND interest_paid + interest_waived <= interest_due),
    CONSTRAINT ck_installment_interest_first CHECK (
        principal_paid = 0 OR interest_paid + interest_waived = interest_due),
    CONSTRAINT ck_installment_status CHECK (
        (status = 'PENDING' AND principal_paid + interest_paid + interest_waived = 0)
        OR (status = 'PARTIAL' AND interest_waived = 0
            AND principal_paid + interest_paid > 0
            AND principal_paid + interest_paid < principal_due + interest_due)
        OR (status = 'PAID' AND principal_paid = principal_due
            AND interest_paid + interest_waived = interest_due));

-- La clave única de payment_id también sirve para descartar los pagos revertidos al buscar el último.
CREATE TABLE payment_reversal (
    id BIGINT IDENTITY(1, 1) NOT NULL,
    payment_id BIGINT NOT NULL,
    reason NVARCHAR(500) NOT NULL,
    idempotency_key VARCHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    request_hash CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    principal_balance_after DECIMAL(19, 2) NOT NULL,
    created_at DATETIME2 NOT NULL,
    created_by BIGINT NOT NULL,
    CONSTRAINT pk_payment_reversal PRIMARY KEY (id),
    CONSTRAINT uq_payment_reversal_payment UNIQUE (payment_id),
    CONSTRAINT uq_payment_reversal_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT fk_payment_reversal_payment FOREIGN KEY (payment_id) REFERENCES payment (id),
    CONSTRAINT fk_payment_reversal_created_by FOREIGN KEY (created_by) REFERENCES app_user (id),
    CONSTRAINT ck_payment_reversal_reason CHECK (LEN(TRIM(reason)) > 0),
    CONSTRAINT ck_payment_reversal_idempotency_key CHECK (LEN(TRIM(idempotency_key)) > 0),
    CONSTRAINT ck_payment_reversal_request_hash CHECK (request_hash NOT LIKE '%[^0-9a-f]%'),
    CONSTRAINT ck_payment_reversal_principal_balance_after CHECK (principal_balance_after > 0)
);

-- El usuario puede faltar si los scripts se ejecutan a mano sobre una base sin usuarios.
IF USER_ID(N'loans_app') IS NOT NULL
    -- Un reverso no se deshace. La lectura ya la concede db_datareader.
    GRANT INSERT ON payment_reversal TO loans_app;
