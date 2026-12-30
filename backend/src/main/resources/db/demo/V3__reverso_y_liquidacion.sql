SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @today DATE = CAST(SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time' AS DATE);
-- Las horas están en UTC: las 15:00 son las 9:00 en Guatemala, que no cambia de hora.
DECLARE @nine_today DATETIME2 = DATEADD(HOUR, 15, CAST(@today AS DATETIME2));
DECLARE @author BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = 'system:demo-data');
DECLARE @officer BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = '5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1001');
DECLARE @supervisor BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = '5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1003');

-- El préstamo 1 se liquida y el 2 tiene un pago revertido. Los dos siguen en su primera cuota.
DECLARE @application TABLE (
    demo_key INT PRIMARY KEY, amount DECIMAL(19, 2), term INT, purpose NVARCHAR(250), decision_note NVARCHAR(500),
    loan_status VARCHAR(20), decided_days_ago INT);
INSERT INTO @application VALUES
    (1, 6000.00, 12, N'Compra de computadora', N'Monto acorde a los ingresos', 'PAID_OFF', 18),
    (2, 4000.00, 10, N'Reparaciones del hogar', N'Monto acorde a los ingresos', 'ACTIVE', 16);

-- Si la clienta ya no existe, o el modelo cambió de nombre o de límites, no se carga nada.
DECLARE @inserted TABLE (demo_key INT PRIMARY KEY, application_id BIGINT);
MERGE INTO loan_application t
USING (
    SELECT a.*, c.id AS client_id, p.id AS product_id, p.annual_rate, p.min_amount, p.min_term, p.max_term
    FROM @application a
    JOIN client c ON c.document_number = '9999000050101' AND c.created_by = @author AND c.deleted_at IS NULL
    JOIN loan_product p ON p.name = N'Préstamo personal'
        AND a.amount BETWEEN p.min_amount AND p.max_amount AND a.term BETWEEN p.min_term AND p.max_term
) s ON 1 = 0
WHEN NOT MATCHED THEN
    INSERT (client_id, product_id, requested_amount, requested_term, purpose, monthly_income, occupation, status,
        annual_rate, min_amount, min_term, max_term, assigned_to, assigned_at, decision_note, decided_by, decided_at,
        created_at, created_by, version)
    VALUES (s.client_id, s.product_id, s.amount, s.term, s.purpose, 4000.00, N'Estudiante', 'APPROVED',
        s.annual_rate, s.min_amount, s.min_term, s.max_term, @officer,
        DATEADD(HOUR, 1, DATEADD(DAY, -s.decided_days_ago - 1, @nine_today)), s.decision_note, @officer,
        DATEADD(HOUR, 1, DATEADD(DAY, -s.decided_days_ago, @nine_today)),
        DATEADD(DAY, -s.decided_days_ago - 1, @nine_today), @author, 2)
OUTPUT s.demo_key, INSERTED.id INTO @inserted;

INSERT INTO application_assignment (application_id, assigned_to, created_at, created_by)
SELECT la.id, la.assigned_to, la.assigned_at, la.assigned_to
FROM @inserted i
JOIN loan_application la ON la.id = i.application_id;

INSERT INTO loan (application_id, principal, annual_rate, term_months, disbursement_date, status, created_at,
    created_by)
SELECT la.id, a.amount, la.annual_rate, a.term, DATEADD(DAY, -a.decided_days_ago, @today), a.loan_status,
    la.decided_at, @officer
FROM @application a
JOIN @inserted i ON i.demo_key = a.demo_key
JOIN loan_application la ON la.id = i.application_id;

DECLARE @schedule TABLE (
    demo_key INT PRIMARY KEY, loan_id BIGINT, term INT, disbursed_on DATE, monthly_rate DECIMAL(19, 16),
    growth DECIMAL(19, 16), quota DECIMAL(19, 2), balance DECIMAL(19, 2));
INSERT INTO @schedule
SELECT i.demo_key, l.id, l.term_months, l.disbursement_date, l.annual_rate / 12, 1, 0, l.principal
FROM @inserted i
JOIN loan l ON l.application_id = i.application_id;

DECLARE @k INT = 1, @last INT = (SELECT MAX(term) FROM @schedule);
WHILE @k <= @last
BEGIN
    UPDATE @schedule SET growth = growth * (1 + monthly_rate) WHERE @k <= term;
    SET @k += 1;
END;
UPDATE @schedule
SET quota = ROUND(balance * CAST(CAST(monthly_rate * growth AS DECIMAL(19, 16)) / (growth - 1) AS DECIMAL(19, 16)), 2);

SET @k = 1;
WHILE @k <= @last
BEGIN
    INSERT INTO installment (loan_id, number, due_date, principal_due, interest_due, principal_paid, interest_paid,
        status)
    SELECT s.loan_id, @k, DATEADD(MONTH, @k, s.disbursed_on), IIF(@k = s.term, s.balance, s.quota - i.interest),
        i.interest, 0, 0, 'PENDING'
    FROM @schedule s
    CROSS APPLY (SELECT CAST(ROUND(s.balance * s.monthly_rate, 2) AS DECIMAL(19, 2)) AS interest) i
    WHERE @k <= s.term;

    UPDATE s SET balance = s.balance - i.principal_due
    FROM @schedule s
    JOIN installment i ON i.loan_id = s.loan_id AND i.number = @k;
    SET @k += 1;
END;

-- paid_from y paid_to acumulan lo cobrado de la primera cuota. La liquidación cobra todo lo que falta.
DECLARE @payment TABLE (
    idempotency_key VARCHAR(64) COLLATE Latin1_General_100_BIN2 PRIMARY KEY, demo_key INT, position INT,
    kind VARCHAR(20), paid_from DECIMAL(19, 2), paid_to DECIMAL(19, 2), days_ago INT);
INSERT INTO @payment
SELECT LOWER(CONVERT(VARCHAR(36), NEWID())), v.demo_key, v.position, v.kind, v.paid_from, v.paid_to, v.days_ago
FROM (VALUES
    (1, 1, 'REGULAR', 0, 200, 10),
    (1, 2, 'SETTLEMENT', 200, NULL, 4),
    (2, 1, 'REGULAR', 0, 300, 9),
    (2, 2, 'REGULAR', 300, 400, 6)) v (demo_key, position, kind, paid_from, paid_to, days_ago);

DECLARE @allocation TABLE (
    idempotency_key VARCHAR(64) COLLATE Latin1_General_100_BIN2, demo_key INT, position INT, installment_id BIGINT,
    interest DECIMAL(19, 2), principal DECIMAL(19, 2));
INSERT INTO @allocation
SELECT p.idempotency_key, p.demo_key, p.position, i.id,
    LEAST(p.paid_to, i.interest_due) - LEAST(p.paid_from, i.interest_due),
    (p.paid_to - LEAST(p.paid_to, i.interest_due)) - (p.paid_from - LEAST(p.paid_from, i.interest_due))
FROM @payment p
JOIN @schedule s ON s.demo_key = p.demo_key
JOIN installment i ON i.loan_id = s.loan_id AND i.number = 1
WHERE p.kind = 'REGULAR'
UNION ALL
SELECT p.idempotency_key, p.demo_key, p.position, i.id,
    IIF(i.number = 1, i.interest_due - LEAST(p.paid_from, i.interest_due), 0),
    i.principal_due - IIF(i.number = 1, p.paid_from - LEAST(p.paid_from, i.interest_due), 0)
FROM @payment p
JOIN @schedule s ON s.demo_key = p.demo_key
JOIN installment i ON i.loan_id = s.loan_id
WHERE p.kind = 'SETTLEMENT';

INSERT INTO payment (loan_id, kind, amount, received_by, paid_at, idempotency_key, request_hash,
    principal_balance_after, created_at, created_by)
SELECT s.loan_id, p.kind, t.amount, @author, m.paid_at, p.idempotency_key,
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONCAT(s.loan_id, '|', t.amount)), 2)),
    l.principal - b.principal, m.paid_at, @author
FROM @payment p
JOIN @schedule s ON s.demo_key = p.demo_key
JOIN loan l ON l.id = s.loan_id
CROSS APPLY (SELECT DATEADD(HOUR, 2, DATEADD(DAY, -p.days_ago, @nine_today)) AS paid_at) m
CROSS APPLY (SELECT CAST(SUM(a.interest + a.principal) AS DECIMAL(19, 2)) AS amount
             FROM @allocation a WHERE a.idempotency_key = p.idempotency_key) t
CROSS APPLY (SELECT SUM(a.principal) AS principal
             FROM @allocation a WHERE a.demo_key = p.demo_key AND a.position <= p.position) b
ORDER BY m.paid_at;

INSERT INTO payment_allocation (payment_id, installment_id, principal, interest)
SELECT py.id, a.installment_id, a.principal, a.interest
FROM @allocation a
JOIN payment py ON py.idempotency_key = a.idempotency_key
ORDER BY py.id, a.installment_id;

INSERT INTO payment_reversal (payment_id, reason, idempotency_key, request_hash, principal_balance_after, created_at,
    created_by)
SELECT py.id, r.reason, LOWER(CONVERT(VARCHAR(36), NEWID())),
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONCAT(py.id, '|', r.reason)), 2)),
    py.principal_balance_after + a.principal, DATEADD(DAY, -5, @nine_today), @supervisor
FROM @payment p
JOIN payment py ON py.idempotency_key = p.idempotency_key
JOIN @allocation a ON a.idempotency_key = p.idempotency_key
CROSS APPLY (SELECT N'El cobro correspondía a otro préstamo' AS reason) r
WHERE p.demo_key = 2 AND p.position = 2;

-- El pago revertido conserva su reparto, pero no cuenta en las cuotas.
UPDATE i
SET principal_paid = a.principal, interest_paid = a.interest,
    interest_waived = IIF(s.demo_key = 1, i.interest_due - a.interest, 0),
    status = IIF(a.principal = i.principal_due, 'PAID', 'PARTIAL')
FROM installment i
JOIN @schedule s ON s.loan_id = i.loan_id
JOIN (SELECT pa.installment_id, SUM(pa.principal) AS principal, SUM(pa.interest) AS interest
      FROM payment_allocation pa
      WHERE NOT EXISTS (SELECT 1 FROM payment_reversal r WHERE r.payment_id = pa.payment_id)
      GROUP BY pa.installment_id) a ON a.installment_id = i.id;
