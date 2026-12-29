SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @today DATE = CAST(SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time' AS DATE);

-- Keycloak identifica a las personas con un UUID, por lo que este valor no puede ser de nadie.
INSERT INTO app_user (keycloak_sub, display_name) VALUES ('system:demo-data', N'Carga de demostración');
DECLARE @author BIGINT = SCOPE_IDENTITY();

DECLARE @product BIGINT, @rate DECIMAL(9, 6);
SELECT @product = id, @rate = annual_rate FROM loan_product WHERE name = N'Préstamo personal';

-- Los diez días de margen dejan la última cuota ya vencida aunque el mes sea más corto.
DECLARE @current DATE = DATEADD(DAY, -10, DATEADD(MONTH, -4, @today));
DECLARE @overdue DATE = DATEADD(DAY, -10, DATEADD(MONTH, -5, @today));
DECLARE @paid DATE = DATEADD(DAY, -10, DATEADD(MONTH, -8, @today));

DECLARE @client TABLE (
    document_type VARCHAR(10), document_number VARCHAR(20) COLLATE Latin1_General_100_CI_AI PRIMARY KEY,
    first_name NVARCHAR(100), last_name NVARCHAR(100), birth_date DATE, address NVARCHAR(250), email NVARCHAR(254), phone VARCHAR(16),
    nit VARCHAR(15), created_on DATE);
INSERT INTO @client VALUES
    ('DPI', '9999000010101', N'Ana', N'Ejemplo Aldía', '1988-05-14',
        N'Calle Ficticia 1, zona 1, Guatemala', N'ana.ejemplo@example.com', '+50200000001', '00000001',
        DATEADD(DAY, -2, @current)),
    ('DPI', '9999000020101', N'Luis', N'Ejemplo Atraso', '1979-11-02',
        N'Calle Ficticia 2, zona 2, Guatemala', N'luis.ejemplo@example.com', '+50200000002', NULL,
        DATEADD(DAY, -2, @overdue)),
    ('DPI', '9999000030101', N'María', N'Ejemplo Pagado', '1992-02-29',
        N'Calle Ficticia 3, zona 3, Guatemala', N'maria.ejemplo@example.com', '+50200000003', '00000003',
        DATEADD(DAY, -2, @paid)),
    ('PASSPORT', 'DEMO00004', N'Carlos', N'Ejemplo Proceso', '1985-08-20',
        N'Calle Ficticia 4, zona 4, Guatemala', N'carlos.ejemplo@example.com', '+50200000004', NULL,
        DATEADD(DAY, -3, @today)),
    ('DPI', '9999000050101', N'Sofía', N'Ejemplo Rechazo', '1996-12-31',
        N'Calle Ficticia 5, zona 5, Guatemala', N'sofia.ejemplo@example.com', '+50200000005', NULL,
        DATEADD(DAY, -20, @today));

-- Las horas están en UTC: las 15:00 son las 9:00 en Guatemala, que no cambia de hora.
INSERT INTO client (document_type, document_number, first_name, last_name, birth_date, address, email, phone, nit,
    created_at, created_by, version)
SELECT document_type, document_number, first_name, last_name, birth_date, address, email, phone, nit,
    DATEADD(HOUR, 15, CAST(created_on AS DATETIME2)), @author, 0
FROM @client
ORDER BY document_number;

DECLARE @application TABLE (
    document_number VARCHAR(20) COLLATE Latin1_General_100_CI_AI, amount DECIMAL(19, 2), term INT, purpose NVARCHAR(250),
    monthly_income DECIMAL(19, 2), occupation NVARCHAR(100), notes NVARCHAR(500), status VARCHAR(20),
    decision_note NVARCHAR(500), created_on DATE, decided_on DATE);
INSERT INTO @application VALUES
    ('9999000010101', 10000.00, 12, N'Remodelación de vivienda', 8500.00, N'Docente', NULL,
        'APPROVED', N'Ingresos verificados', DATEADD(DAY, -2, @current), @current),
    ('9999000020101', 25000.00, 24, N'Compra de mobiliario', 12000.00, N'Comerciante', NULL,
        'APPROVED', N'Capacidad de pago suficiente', DATEADD(DAY, -2, @overdue), @overdue),
    ('9999000030101', 5000.00, 6, N'Gastos de estudio', 7000.00, N'Diseñadora', NULL,
        'APPROVED', NULL, DATEADD(DAY, -2, @paid), @paid),
    ('9999000030101', 15000.00, 18, N'Compra de equipo de trabajo', 7500.00, N'Diseñadora',
        N'Ya pagó un préstamo anterior', 'IN_PROCESS', NULL, DATEADD(DAY, -1, @today), NULL),
    ('DEMO00004', 40000.00, 36, N'Compra de vehículo', 15000.00, N'Consultor', N'Entrega constancia de ingresos',
        'IN_PROCESS', NULL, DATEADD(DAY, -3, @today), NULL),
    ('9999000050101', 80000.00, 48, N'Capital de trabajo', 4000.00, N'Estudiante', NULL,
        'REJECTED', N'Los ingresos no cubren la cuota', DATEADD(DAY, -20, @today), DATEADD(DAY, -18, @today));

INSERT INTO loan_application (client_id, product_id, requested_amount, requested_term, purpose, monthly_income,
    occupation, notes, status, decision_note, decided_by, decided_at, created_at, created_by, version)
SELECT c.id, @product, a.amount, a.term, a.purpose, a.monthly_income, a.occupation, a.notes, a.status,
    a.decision_note, IIF(a.decided_on IS NULL, NULL, @author),
    DATEADD(HOUR, 16, CAST(a.decided_on AS DATETIME2)), DATEADD(HOUR, 15, CAST(a.created_on AS DATETIME2)),
    @author, IIF(a.decided_on IS NULL, 0, 1)
FROM @application a
JOIN client c ON c.document_number = a.document_number AND c.created_by = @author
ORDER BY a.created_on;

INSERT INTO loan (application_id, principal, annual_rate, term_months, disbursement_date, status, created_at,
    created_by)
SELECT la.id, a.amount, @rate, a.term, a.decided_on, IIF(a.decided_on = @paid, 'PAID_OFF', 'ACTIVE'),
    la.decided_at, @author
FROM @application a
JOIN client c ON c.document_number = a.document_number AND c.created_by = @author
JOIN loan_application la ON la.client_id = c.id AND la.status = 'APPROVED'
WHERE a.status = 'APPROVED'
ORDER BY a.decided_on;

DECLARE @monthly_rate DECIMAL(19, 16) = @rate / 12;
DECLARE @schedule TABLE (
    loan_id BIGINT PRIMARY KEY, term INT, disbursed_on DATE, growth DECIMAL(19, 16), quota DECIMAL(19, 2),
    balance DECIMAL(19, 2));
INSERT INTO @schedule
SELECT id, term_months, disbursement_date, 1, 0, principal FROM loan WHERE created_by = @author;

DECLARE @k INT = 1, @last INT = (SELECT MAX(term) FROM @schedule);
WHILE @k <= @last
BEGIN
    UPDATE @schedule SET growth = growth * (1 + @monthly_rate) WHERE @k <= term;
    SET @k += 1;
END;
UPDATE @schedule
SET quota = ROUND(balance * CAST(CAST(@monthly_rate * growth AS DECIMAL(19, 16)) / (growth - 1) AS DECIMAL(19, 16)), 2);

SET @k = 1;
WHILE @k <= @last
BEGIN
    INSERT INTO installment (loan_id, number, due_date, principal_due, interest_due, principal_paid, interest_paid,
        status)
    SELECT s.loan_id, @k, DATEADD(MONTH, @k, s.disbursed_on), IIF(@k = s.term, s.balance, s.quota - i.interest),
        i.interest, 0, 0, 'PENDING'
    FROM @schedule s
    CROSS APPLY (SELECT CAST(ROUND(s.balance * @monthly_rate, 2) AS DECIMAL(19, 2)) AS interest) i
    WHERE @k <= s.term;

    UPDATE s SET balance = s.balance - i.principal_due
    FROM @schedule s
    JOIN installment i ON i.loan_id = s.loan_id AND i.number = @k;
    SET @k += 1;
END;

-- Cada pago deja cubiertas las cuotas indicadas más un importe adicional de la siguiente.
DECLARE @plan TABLE (
    disbursed_on DATE, due_number INT, days_after_due INT, covered_installments INT, extra DECIMAL(19, 2));
INSERT INTO @plan VALUES
    (@current, 1, -2, 1, 0), (@current, 2, 0, 2, 0), (@current, 3, -1, 3, 0), (@current, 4, 0, 4, 0),
    (@current, 4, 5, 4, 500.00),
    (@overdue, 1, 0, 1, 0), (@overdue, 2, 7, 2, 500.00),
    (@paid, 1, 0, 1, 0), (@paid, 2, -3, 2, 0), (@paid, 3, 0, 3, 0), (@paid, 4, -1, 4, 0), (@paid, 5, 0, 5, 0),
    (@paid, 6, -2, 6, 0);

DECLARE @payment TABLE (
    loan_id BIGINT, paid_at DATETIME2, idempotency_key VARCHAR(64) COLLATE Latin1_General_100_BIN2 PRIMARY KEY,
    paid_from DECIMAL(19, 2), paid_to DECIMAL(19, 2));
INSERT INTO @payment
SELECT p.loan_id, p.paid_at, LOWER(CONVERT(VARCHAR(36), NEWID())),
    LAG(p.paid_to, 1, 0) OVER (PARTITION BY p.loan_id ORDER BY p.paid_at), p.paid_to
FROM (
    SELECT l.id AS loan_id, DATEADD(HOUR, 17, CAST(DATEADD(DAY, p.days_after_due, i.due_date) AS DATETIME2)) AS paid_at,
        p.extra + (SELECT SUM(c.principal_due + c.interest_due) FROM installment c
                   WHERE c.loan_id = l.id AND c.number <= p.covered_installments) AS paid_to
    FROM @plan p
    JOIN loan l ON l.disbursement_date = p.disbursed_on AND l.created_by = @author
    JOIN installment i ON i.loan_id = l.id AND i.number = p.due_number
) p;

-- Tramos acumulados en el orden de cobro: cuota más antigua y, en ella, primero el interés.
DECLARE @charge TABLE (
    loan_id BIGINT, installment_id BIGINT, is_principal INT, charged_from DECIMAL(19, 2), charged_to DECIMAL(19, 2));
INSERT INTO @charge
SELECT t.loan_id, t.id, t.is_principal, t.charged_to - t.amount, t.charged_to
FROM (
    SELECT i.loan_id, i.id, v.is_principal, v.amount,
        SUM(v.amount) OVER (PARTITION BY i.loan_id ORDER BY i.number, v.is_principal ROWS UNBOUNDED PRECEDING) AS charged_to
    FROM installment i
    JOIN loan l ON l.id = i.loan_id AND l.created_by = @author
    CROSS APPLY (VALUES (0, i.interest_due), (1, i.principal_due)) v (is_principal, amount)
) t;

INSERT INTO payment (loan_id, amount, received_by, paid_at, idempotency_key, request_hash, principal_balance_after,
    created_at, created_by)
SELECT p.loan_id, a.amount, @author, p.paid_at, p.idempotency_key,
    LOWER(CONVERT(CHAR(64), HASHBYTES('SHA2_256', CONCAT(p.loan_id, '|', a.amount)), 2)),
    l.principal - (SELECT SUM(o.amount)
                   FROM (SELECT LEAST(c.charged_to, p.paid_to) - c.charged_from AS amount
                         FROM @charge c
                         WHERE c.loan_id = p.loan_id AND c.is_principal = 1 AND c.charged_from < p.paid_to) o),
    p.paid_at, @author
FROM @payment p
JOIN loan l ON l.id = p.loan_id
CROSS APPLY (SELECT CAST(p.paid_to - p.paid_from AS DECIMAL(19, 2)) AS amount) a
ORDER BY p.paid_at;

INSERT INTO payment_allocation (payment_id, installment_id, principal, interest)
SELECT py.id, c.installment_id, SUM(c.is_principal * o.amount), SUM((1 - c.is_principal) * o.amount)
FROM @payment p
JOIN payment py ON py.idempotency_key = p.idempotency_key
JOIN @charge c ON c.loan_id = p.loan_id AND c.charged_from < p.paid_to AND c.charged_to > p.paid_from
CROSS APPLY (SELECT LEAST(c.charged_to, p.paid_to) - GREATEST(c.charged_from, p.paid_from) AS amount) o
GROUP BY py.id, c.installment_id
ORDER BY py.id, c.installment_id;

UPDATE i
SET principal_paid = a.principal, interest_paid = a.interest,
    status = IIF(a.principal + a.interest = i.principal_due + i.interest_due, 'PAID', 'PARTIAL')
FROM installment i
JOIN (SELECT pa.installment_id, SUM(pa.principal) AS principal, SUM(pa.interest) AS interest
      FROM payment_allocation pa
      JOIN payment py ON py.id = pa.payment_id AND py.created_by = @author
      GROUP BY pa.installment_id) a ON a.installment_id = i.id;
