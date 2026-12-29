SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @today DATE = CAST(SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time' AS DATE);
-- Las horas están en UTC: las 15:00 son las 9:00 en Guatemala, que no cambia de hora.
DECLARE @nine_today DATETIME2 = DATEADD(HOUR, 15, CAST(@today AS DATETIME2));
DECLARE @author BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = 'system:demo-data');

-- Identificadores de las cuentas de demostración del Realm. Su primer acceso reutiliza estas filas.
DECLARE @staff TABLE (keycloak_sub VARCHAR(64) COLLATE Latin1_General_100_BIN2, display_name NVARCHAR(100));
INSERT INTO @staff VALUES
    ('5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1001', N'Ana Morales'),
    ('5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1003', N'Sofía Castillo');
INSERT INTO app_user (keycloak_sub, display_name)
SELECT s.keycloak_sub, s.display_name
FROM @staff s
WHERE NOT EXISTS (SELECT 1 FROM app_user u WHERE u.keycloak_sub = s.keycloak_sub);
DECLARE @officer BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = '5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1001');
DECLARE @supervisor BIGINT = (SELECT id FROM app_user WHERE keycloak_sub = '5b0f6a51-6f0e-4c39-9d3b-0c1f5a7e1003');

INSERT INTO loan_product (name, annual_rate, min_amount, max_amount, min_term, max_term, active)
VALUES (N'Préstamo para vehículo', 0.095000, 10000.00, 250000.00, 12, 84, 1),
    (N'Préstamo de temporada', 0.180000, 500.00, 15000.00, 3, 12, 0);

DECLARE @application TABLE (
    demo_key INT PRIMARY KEY, document_number VARCHAR(20) COLLATE Latin1_General_100_CI_AI,
    product NVARCHAR(100), amount DECIMAL(19, 2), term INT, purpose NVARCHAR(250), monthly_income DECIMAL(19, 2),
    occupation NVARCHAR(100), days_ago INT);
INSERT INTO @application VALUES
    (1, '9999000010101', N'Préstamo para vehículo', 60000.00, 48, N'Compra de vehículo familiar', 8500.00, N'Docente', 9),
    (2, '9999000010101', N'Préstamo personal', 8000.00, 12, N'Gastos médicos', 8500.00, N'Docente', 2),
    (3, '9999000020101', N'Préstamo para vehículo', 120000.00, 60, N'Vehículo de reparto', 12000.00, N'Comerciante', 7),
    (4, '9999000020101', N'Préstamo de temporada', 6000.00, 10, N'Compra de inventario', 12000.00, N'Comerciante', 6),
    (5, '9999000030101', N'Préstamo de temporada', 3000.00, 6, N'Pago de matrícula', 7500.00, N'Diseñadora', 5),
    (6, 'DEMO00004', N'Préstamo personal', 20000.00, 24, N'Gastos de mudanza', 15000.00, N'Consultor', 2),
    (7, '9999000050101', N'Préstamo personal', 5000.00, 12, N'Curso de capacitación', 4000.00, N'Estudiante', 1),
    (8, '9999000050101', N'Préstamo para vehículo', 15000.00, 36, N'Compra de motocicleta', 4000.00, N'Estudiante', 3);

DECLARE @assignment TABLE (
    demo_key INT, position INT, assigned_from BIGINT, assigned_to BIGINT, reason NVARCHAR(500), days_ago INT,
    created_by BIGINT);
INSERT INTO @assignment VALUES
    (2, 1, NULL, @officer, NULL, 1, @officer),
    (3, 1, NULL, @officer, NULL, 6, @officer),
    (3, 2, @officer, @supervisor, N'El monto requiere revisión de supervisión', 4, @supervisor),
    (5, 1, NULL, @officer, N'Se asigna a quien ya atiende a la cliente', 4, @supervisor),
    (8, 1, NULL, @supervisor, NULL, 2, @supervisor);

-- La base puede llevar tiempo en uso: se omiten los clientes eliminados y se respeta el tope de cinco en proceso.
DECLARE @inserted TABLE (demo_key INT, application_id BIGINT);
MERGE INTO loan_application t
USING (
    SELECT a.*, c.id AS client_id, p.id AS product_id, p.annual_rate, p.min_amount, p.min_term, p.max_term,
        l.assigned_to, l.days_ago AS assigned_days_ago, ISNULL(l.position, 0) AS version,
        ROW_NUMBER() OVER (PARTITION BY c.id ORDER BY a.demo_key)
            + (SELECT COUNT(*) FROM loan_application o WHERE o.client_id = c.id AND o.status = 'IN_PROCESS') AS open_count
    FROM @application a
    JOIN client c ON c.document_number = a.document_number AND c.created_by = @author AND c.deleted_at IS NULL
    JOIN loan_product p ON p.name = a.product
    OUTER APPLY (SELECT TOP 1 * FROM @assignment s WHERE s.demo_key = a.demo_key ORDER BY s.position DESC) l
) s ON 1 = 0
WHEN NOT MATCHED AND s.open_count <= 5 THEN
    INSERT (client_id, product_id, requested_amount, requested_term, purpose, monthly_income, occupation, status,
        annual_rate, min_amount, min_term, max_term, assigned_to, assigned_at, created_at, created_by, version)
    VALUES (s.client_id, s.product_id, s.amount, s.term, s.purpose, s.monthly_income, s.occupation, 'IN_PROCESS',
        s.annual_rate, s.min_amount, s.min_term, s.max_term, s.assigned_to,
        DATEADD(DAY, -s.assigned_days_ago, @nine_today), DATEADD(DAY, -s.days_ago, @nine_today), @author, s.version)
OUTPUT s.demo_key, INSERTED.id INTO @inserted;

INSERT INTO application_assignment (application_id, assigned_from, assigned_to, reason, created_at, created_by)
SELECT i.application_id, a.assigned_from, a.assigned_to, a.reason, DATEADD(DAY, -a.days_ago, @nine_today), a.created_by
FROM @assignment a
JOIN @inserted i ON i.demo_key = a.demo_key
ORDER BY a.days_ago DESC, a.demo_key;
