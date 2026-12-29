-- La aplicación lee todo y solo escribe donde se le concede. Una tabla nueva necesita su propio GRANT.
-- El usuario puede faltar si los scripts se ejecutan a mano sobre una base sin usuarios.
IF USER_ID(N'loans_app') IS NOT NULL
BEGIN
    IF IS_ROLEMEMBER(N'db_datawriter', N'loans_app') = 1
        ALTER ROLE db_datawriter DROP MEMBER loans_app;

    GRANT INSERT, UPDATE, DELETE ON app_user TO loans_app;
    GRANT INSERT, UPDATE, DELETE ON client TO loans_app;
    GRANT INSERT, UPDATE, DELETE ON loan_application TO loans_app;
    GRANT INSERT, UPDATE, DELETE ON loan TO loans_app;
    GRANT INSERT, UPDATE, DELETE ON installment TO loans_app;

    -- Los pagos confirmados no se editan ni se borran.
    GRANT INSERT ON payment TO loans_app;
    GRANT INSERT ON payment_allocation TO loans_app;
END;
