SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @today DATE = CAST(SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time' AS DATE);
-- Las horas están en UTC: las 15:00 son las 9:00 en Guatemala, que no cambia de hora.
DECLARE @nine_today DATETIME2 = DATEADD(HOUR, 15, CAST(@today AS DATETIME2));
DECLARE @author BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = 'system:demo-data');
DECLARE @portal BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = 'system:public-portal');
DECLARE @officer BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = '5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1001');

-- El documento de la solicitud 1 coincide con el de una clienta ficticia. El de la 2 no coincide con ninguno.
DECLARE @request TABLE (
    demo_key INT PRIMARY KEY, document_number VARCHAR(20), first_name NVARCHAR(100), last_name NVARCHAR(100),
    birth_date DATE, address NVARCHAR(250), email NVARCHAR(254), phone VARCHAR(16), product NVARCHAR(100),
    amount DECIMAL(19, 2), term INT, purpose NVARCHAR(250), monthly_income DECIMAL(19, 2), occupation NVARCHAR(100),
    days_ago INT);
INSERT INTO @request VALUES
    (1, '9999000030101', N'María', N'Ejemplo Pagado', '1992-02-29', N'Dirección ficticia 31, zona 3, Guatemala',
        N'maria.portal@example.com', '55550131', N'Préstamo personal', 12000.00, 18, N'Remodelación de cocina',
        7500.00, N'Diseñadora', 2),
    (2, '9999000060101', N'Pedro', N'Ejemplo Portal', '1990-07-15', N'Dirección ficticia 60, zona 6, Guatemala',
        N'pedro.portal@example.com', '55550160', N'Préstamo personal', 9000.00, 12, N'Compra de herramientas',
        6000.00, N'Carpintero', 1);

DECLARE @received TABLE (demo_key INT PRIMARY KEY, application_id BIGINT);
MERGE INTO loan_application t
USING (
    SELECT r.*, p.id AS product_id, p.annual_rate, p.min_amount, p.min_term, p.max_term
    FROM @request r
    JOIN loan_product p ON p.name = r.product AND p.active = 1
        AND r.amount BETWEEN p.min_amount AND p.max_amount AND r.term BETWEEN p.min_term AND p.max_term
) s ON 1 = 0
WHEN NOT MATCHED THEN
    INSERT (product_id, requested_amount, requested_term, purpose, monthly_income, occupation, status,
        annual_rate, min_amount, min_term, max_term, created_at, created_by, version)
    VALUES (s.product_id, s.amount, s.term, s.purpose, s.monthly_income, s.occupation, 'IN_PROCESS',
        s.annual_rate, s.min_amount, s.min_term, s.max_term, DATEADD(DAY, -s.days_ago, @nine_today), @portal, 0)
OUTPUT s.demo_key, INSERTED.id INTO @received;

-- Los resúmenes son aleatorios: nadie conoce los códigos de seguimiento ni las claves de envío.
INSERT INTO applicant (application_id, tracking_hash, submission_hash, request_hash, privacy_version, document_type,
    document_number, first_name, last_name, birth_date, address, email, phone)
SELECT i.application_id,
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONVERT(VARCHAR(36), NEWID())), 2)),
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONVERT(VARCHAR(36), NEWID())), 2)),
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONVERT(VARCHAR(36), NEWID())), 2)),
    'demo', 'DPI', r.document_number, r.first_name, r.last_name, r.birth_date, r.address, r.email, r.phone
FROM @request r
JOIN @received i ON i.demo_key = r.demo_key;

-- Préstamo de 8000.00 a 12 meses. Tras pagar la primera cuota, un abono deja el saldo en 5000.00.
-- Si la clienta ya no existe, o el modelo cambió de nombre o de límites, no se carga.
DECLARE @approved TABLE (application_id BIGINT);
INSERT INTO loan_application (client_id, product_id, requested_amount, requested_term, purpose, monthly_income,
    occupation, status, annual_rate, min_amount, min_term, max_term, assigned_to, assigned_at, decision_note,
    decided_by, decided_at, created_at, created_by, version)
OUTPUT INSERTED.id INTO @approved
SELECT c.id, p.id, 8000.00, 12, N'Compra de instrumento musical', 4000.00, N'Estudiante', 'APPROVED', p.annual_rate,
    p.min_amount, p.min_term, p.max_term, @officer, DATEADD(HOUR, 1, DATEADD(DAY, -15, @nine_today)),
    N'Monto acorde a los ingresos', @officer, DATEADD(HOUR, 1, DATEADD(DAY, -14, @nine_today)),
    DATEADD(DAY, -15, @nine_today), @author, 2
FROM client c
JOIN loan_product p ON p.name = N'Préstamo personal'
    AND 8000.00 BETWEEN p.min_amount AND p.max_amount AND 12 BETWEEN p.min_term AND p.max_term
WHERE c.document_number = '9999000050101' AND c.created_by = @author AND c.deleted_at IS NULL;

IF EXISTS (SELECT 1 FROM @approved)
BEGIN
    INSERT INTO application_assignment (application_id, assigned_to, created_at, created_by)
    SELECT la.id, la.assigned_to, la.assigned_at, la.assigned_to
    FROM loan_application la
    JOIN @approved a ON a.application_id = la.id;

    INSERT INTO loan (application_id, principal, annual_rate, term_months, disbursement_date, status, created_at,
        created_by)
    SELECT la.id, la.requested_amount, la.annual_rate, la.requested_term, DATEADD(DAY, -14, @today), 'ACTIVE',
        la.decided_at, @officer
    FROM loan_application la
    JOIN @approved a ON a.application_id = la.id;

    DECLARE @loan BIGINT, @term INT, @disbursed_on DATE, @monthly_rate DECIMAL(19, 16), @balance DECIMAL(19, 2);
    SELECT @loan = l.id, @term = l.term_months, @disbursed_on = l.disbursement_date,
        @monthly_rate = l.annual_rate / 12, @balance = l.principal
    FROM loan l
    JOIN @approved a ON a.application_id = l.application_id;

    DECLARE @growth DECIMAL(19, 16) = 1, @k INT = 1;
    WHILE @k <= @term
    BEGIN
        SET @growth = @growth * (1 + @monthly_rate);
        SET @k += 1;
    END;
    DECLARE @quota DECIMAL(19, 2) = ROUND(
        @balance * CAST(CAST(@monthly_rate * @growth AS DECIMAL(19, 16)) / (@growth - 1) AS DECIMAL(19, 16)), 2);

    DECLARE @interest DECIMAL(19, 2), @principal DECIMAL(19, 2);
    SET @k = 1;
    WHILE @k <= @term
    BEGIN
        SET @interest = ROUND(@balance * @monthly_rate, 2);
        SET @principal = IIF(@k = @term, @balance, @quota - @interest);
        INSERT INTO installment (loan_id, number, due_date, principal_due, interest_due, principal_paid,
            interest_paid, status)
        VALUES (@loan, @k, DATEADD(MONTH, @k, @disbursed_on), @principal, @interest, 0, 0, 'PENDING');
        SET @balance -= @principal;
        SET @k += 1;
    END;

    DECLARE @first BIGINT, @first_amount DECIMAL(19, 2), @prepaid DECIMAL(19, 2);
    SELECT @first = i.id, @first_amount = i.principal_due + i.interest_due,
        @prepaid = l.principal - i.principal_due - 5000.00
    FROM installment i
    JOIN loan l ON l.id = i.loan_id
    WHERE i.loan_id = @loan AND i.number = 1;

    INSERT INTO payment (loan_id, kind, amount, received_by, paid_at, idempotency_key, request_hash,
        principal_balance_after, created_at, created_by)
    SELECT @loan, v.kind, v.amount, @author, m.paid_at, LOWER(CONVERT(VARCHAR(36), NEWID())),
        LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONCAT(@loan, '|', v.amount)), 2)), v.balance_after, m.paid_at,
        @author
    FROM (VALUES
        ('REGULAR', @first_amount, 5000.00 + @prepaid, 8),
        ('PRINCIPAL', @prepaid, 5000.00, 3)) v (kind, amount, balance_after, days_ago)
    CROSS APPLY (SELECT DATEADD(HOUR, 2, DATEADD(DAY, -v.days_ago, @nine_today)) AS paid_at) m
    ORDER BY m.paid_at;

    -- El abono no se reparte entre cuotas.
    INSERT INTO payment_allocation (payment_id, installment_id, principal, interest)
    SELECT p.id, i.id, i.principal_due, i.interest_due
    FROM payment p
    JOIN installment i ON i.id = @first
    WHERE p.loan_id = @loan AND p.kind = 'REGULAR';

    UPDATE installment
    SET principal_paid = principal_due, interest_paid = interest_due, status = 'PAID'
    WHERE id = @first;

    -- Se cierran las cuotas posteriores y la misma cuota mensual agota antes el nuevo saldo.
    UPDATE installment SET version_to = 1 WHERE loan_id = @loan AND number > 1;
    UPDATE loan SET principal_prepaid = @prepaid, schedule_version = 2 WHERE id = @loan;

    SET @balance = 5000.00;
    SET @k = 2;
    WHILE @balance > 0
    BEGIN
        SET @interest = ROUND(@balance * @monthly_rate, 2);
        SET @principal = IIF(@k = @term, @balance, LEAST(@balance, @quota - @interest));
        INSERT INTO installment (loan_id, number, due_date, principal_due, interest_due, principal_paid,
            interest_paid, status, version_from)
        VALUES (@loan, @k, DATEADD(MONTH, @k, @disbursed_on), @principal, @interest, 0, 0, 'PENDING', 2);
        SET @balance -= @principal;
        SET @k += 1;
    END;
END;

-- En una base nueva, V3 carga su liquidación después de que el esquema calcule el interés condonado.
UPDATE p
SET interest_waived = w.interest
FROM payment p
CROSS APPLY (SELECT SUM(i.interest_waived) AS interest FROM installment i WHERE i.loan_id = p.loan_id) w
WHERE p.kind = 'SETTLEMENT' AND p.created_by = @author
    AND NOT EXISTS (SELECT 1 FROM payment_reversal r WHERE r.payment_id = p.id);
