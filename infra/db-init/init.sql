-- Se puede ejecutar varias veces. Las contraseñas llegan como variables de entorno de sqlcmd.
SET NOCOUNT ON;
IF DB_ID(N'loans') IS NULL
    CREATE DATABASE loans;
GO

IF SUSER_ID(N'loans_migrator') IS NULL
    CREATE LOGIN loans_migrator WITH PASSWORD = N'$(DB_MIGRATOR_PASSWORD)', DEFAULT_DATABASE = loans;
ELSE
    ALTER LOGIN loans_migrator WITH PASSWORD = N'$(DB_MIGRATOR_PASSWORD)';

IF SUSER_ID(N'loans_app') IS NULL
    CREATE LOGIN loans_app WITH PASSWORD = N'$(DB_APP_PASSWORD)', DEFAULT_DATABASE = loans;
ELSE
    ALTER LOGIN loans_app WITH PASSWORD = N'$(DB_APP_PASSWORD)';
GO

USE loans;
GO

IF USER_ID(N'loans_migrator') IS NULL
    CREATE USER loans_migrator FOR LOGIN loans_migrator;
IF USER_ID(N'loans_app') IS NULL
    CREATE USER loans_app FOR LOGIN loans_app;

ALTER ROLE db_owner ADD MEMBER loans_migrator;
-- Los permisos de escritura de loans_app los concede la migración V3.
ALTER ROLE db_datareader ADD MEMBER loans_app;
GO
