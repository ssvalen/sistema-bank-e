-- V1 es anterior a las condiciones de la solicitud: durante la carga reciben las de su único modelo.
DECLARE @defaults NVARCHAR(MAX);
SELECT @defaults = CONCAT(N'ALTER TABLE loan_application ADD
    CONSTRAINT df_demo_annual_rate DEFAULT ', annual_rate, N' FOR annual_rate,
    CONSTRAINT df_demo_min_amount DEFAULT ', min_amount, N' FOR min_amount,
    CONSTRAINT df_demo_min_term DEFAULT ', min_term, N' FOR min_term,
    CONSTRAINT df_demo_max_term DEFAULT ', max_term, N' FOR max_term')
FROM loan_product
WHERE name = N'Préstamo personal';
IF @defaults IS NOT NULL
    EXEC sp_executesql @defaults;
