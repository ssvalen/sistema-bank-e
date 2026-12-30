-- El portal ya no muestra un aviso de privacidad. Se conserva la versión que aceptaron los envíos anteriores.
-- La columna no se puede modificar mientras dependa de ella la restricción, que admite NULL.
ALTER TABLE applicant DROP CONSTRAINT ck_applicant_privacy_version;
ALTER TABLE applicant ALTER COLUMN privacy_version VARCHAR(20) NULL;
ALTER TABLE applicant ADD CONSTRAINT ck_applicant_privacy_version CHECK (LEN(TRIM(privacy_version)) > 0);
