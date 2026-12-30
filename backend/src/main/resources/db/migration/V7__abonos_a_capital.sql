-- El índice filtrado exige estas opciones al crearlo y en cada escritura. sqlcmd sin -I desactiva la primera.
SET QUOTED_IDENTIFIER, ANSI_NULLS, ANSI_PADDING, ANSI_WARNINGS, ARITHABORT, CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
GO

ALTER TABLE payment DROP CONSTRAINT ck_payment_kind;

ALTER TABLE payment ADD interest_waived DECIMAL(19, 2) NOT NULL CONSTRAINT df_payment_interest_waived DEFAULT 0;

ALTER TABLE loan ADD
    principal_prepaid DECIMAL(19, 2) NOT NULL CONSTRAINT df_loan_principal_prepaid DEFAULT 0,
    schedule_version INT NOT NULL CONSTRAINT df_loan_schedule_version DEFAULT 1;

-- version_to es la última versión del cronograma que incluye la cuota. Sin ella, la cuota está vigente.
ALTER TABLE installment ADD
    version_from INT NOT NULL CONSTRAINT df_installment_version_from DEFAULT 1,
    version_to INT NULL;
GO

-- Una liquidación vigente condonó lo que muestran sus cuotas.
UPDATE p
SET interest_waived = w.interest
FROM payment p
CROSS APPLY (SELECT SUM(i.interest_waived) AS interest FROM installment i WHERE i.loan_id = p.loan_id) w
WHERE p.kind = 'SETTLEMENT' AND NOT EXISTS (SELECT 1 FROM payment_reversal r WHERE r.payment_id = p.id);

-- Una revertida condonó todo el interés de las cuotas posteriores a la que estaba en curso ese día en Guatemala.
-- Que no cobrara interés no basta: la cuota en curso pudo tenerlo ya pagado.
UPDATE p
SET interest_waived = ISNULL(w.interest, 0)
FROM payment p
CROSS APPLY (
    SELECT CAST(p.paid_at AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time' AS DATE) AS paid_on) d
CROSS APPLY (
    SELECT MIN(i.number) AS number FROM installment i WHERE i.loan_id = p.loan_id AND i.due_date >= d.paid_on) c
CROSS APPLY (
    SELECT SUM(i.interest_due) AS interest
    FROM payment_allocation a
    JOIN installment i ON i.id = a.installment_id
    WHERE a.payment_id = p.id AND a.interest = 0 AND i.number > c.number) w
WHERE p.kind = 'SETTLEMENT' AND EXISTS (SELECT 1 FROM payment_reversal r WHERE r.payment_id = p.id);

-- Un abono nunca cubre todo el saldo: para eso está la liquidación.
ALTER TABLE payment ADD
    CONSTRAINT ck_payment_kind CHECK (kind IN ('REGULAR', 'SETTLEMENT', 'PRINCIPAL')),
    CONSTRAINT ck_payment_prepayment CHECK (kind <> 'PRINCIPAL' OR principal_balance_after > 0),
    CONSTRAINT ck_payment_interest_waived CHECK (
        interest_waived >= 0 AND (kind = 'SETTLEMENT' OR interest_waived = 0));

ALTER TABLE loan ADD
    CONSTRAINT ck_loan_principal_prepaid CHECK (principal_prepaid >= 0 AND principal_prepaid < principal),
    CONSTRAINT ck_loan_schedule_version CHECK (
        schedule_version >= 1 AND (principal_prepaid = 0 OR schedule_version > 1));

-- Las claves foráneas usan installment.id, así que no dependen de esta restricción.
ALTER TABLE installment DROP CONSTRAINT uq_installment_loan_number;

-- Solo se cierran cuotas sin nada cobrado.
ALTER TABLE installment ADD
    CONSTRAINT uq_installment_version UNIQUE (loan_id, number, version_from),
    CONSTRAINT ck_installment_version CHECK (
        version_from >= 1 AND (version_to IS NULL OR version_to >= version_from)),
    CONSTRAINT ck_installment_closed CHECK (version_to IS NULL OR status = 'PENDING');

CREATE UNIQUE INDEX uq_installment_loan_number ON installment (loan_id, number) WHERE version_to IS NULL;

-- Sin permisos nuevos: loans_app ya puede insertar y actualizar loan e installment, e insertar en payment.
