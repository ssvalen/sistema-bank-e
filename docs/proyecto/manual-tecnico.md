# Manual técnico

Guía para ejecutar, configurar y mantener el sistema de gestión de préstamos.

## 1. Ejecución

Se necesita Docker con Compose 2.17 o posterior, 6 GB de memoria asignada y los puertos 3000, 8081 y 1433 libres. En Windows, los comandos se ejecutan desde Git Bash.

```bash
bash .github/scripts/create-env.sh   # crea .env con contraseñas aleatorias
docker compose up --build -d         # construye y arranca
docker compose ps                    # estado de los servicios
```

| Dirección | Uso |
|---|---|
| `http://localhost:3000` | Aplicación del personal |
| `http://localhost:3000/solicitar` | Portal público |
| `http://localhost:8081/admin` | Consola de Keycloak |
| `http://localhost:8082` | Swagger de la API, opcional |
| `localhost,1433` | SQL Server, base `loans` |

Los usuarios de demostración son `officer`, `cashier` y `supervisor`, con las contraseñas `DEMO_*_PASSWORD` del archivo `.env`. Se debe ingresar con `localhost`, porque Keycloak rechaza `127.0.0.1`.

| Tarea | Comando |
|---|---|
| Ver registros | `docker compose logs -f backend` |
| Detener y reanudar | `docker compose stop` y `docker compose start` |
| Aplicar un cambio | `docker compose up --build -d` |
| Ver el Swagger | `docker compose --profile docs up -d swagger` |
| Eliminar los contenedores y conservar los datos | `docker compose down` |
| Eliminar también todos los datos | `docker compose down -v` |

## 2. Docker Compose

| Servicio | Función | Imagen |
|---|---|---|
| `db` | SQL Server | `mssql/server:2022-CU28-GDR1-ubuntu-22.04` |
| `db-init` | Crea la base y sus usuarios, y termina | La misma de `db` |
| `keycloak-db` | PostgreSQL de Keycloak | `postgres:17.12-alpine3.25` |
| `keycloak` | Identidad y sesiones | `keycloak/keycloak:26.8.4` |
| `backend` | API | Propia, sobre `eclipse-temurin:17.0.21.1_2-jre-resolute` |
| `frontend` | Nginx con la interfaz | Propia, sobre `nginx-unprivileged:1.30.6-alpine3.24` |
| `swagger` | Documentación de la API, opcional | `swaggerapi/swagger-ui:v5.36.0` |

Cada servicio espera a que el anterior esté disponible, y el backend aplica las migraciones al iniciar. Los datos se guardan en los volúmenes `db-data` y `keycloak-data`. Las redes están separadas, de modo que Nginx solo alcanza al backend y Keycloak no tiene acceso a SQL Server.

Las dos imágenes propias se construyen en dos etapas. La primera compila con Maven o con Node y la segunda contiene solo lo necesario para ejecutar, con un usuario sin privilegios. Todas las imágenes externas están fijadas por versión y por `sha256`. Para actualizar una se cambian ambos valores en `docker-compose.yml` o en el Dockerfile, y se reconstruye después de hacer una copia de seguridad.

| Variable de `.env` | Uso |
|---|---|
| `MSSQL_SA_PASSWORD` | Administrador de SQL Server |
| `DB_MIGRATOR_PASSWORD`, `DB_APP_PASSWORD` | Usuarios de migraciones y de la aplicación |
| `KC_ADMIN_USERNAME`, `KC_ADMIN_PASSWORD` | Administrador de Keycloak, con 12 caracteres o más en la contraseña |
| `KC_DB_PASSWORD` | Base de datos de Keycloak |
| `KC_API_CLIENT_SECRET` | Secreto con el que el backend consulta las sesiones, de 32 caracteres o más |
| `DEMO_*_PASSWORD` | Usuarios de demostración, con 12 caracteres o más |
| `PORTAL_*` | Nombre, contacto y límite de solicitudes del portal, opcionales |

Los datos ficticios se desactivan con `DEMO_DATA: "false"` en el servicio `backend`, antes del primer arranque.

## 3. Keycloak

Keycloak importa la configuración de `infra/keycloak` la primera vez que arranca. Después la conserva en su base de datos, por lo que los cambios en un ambiente existente se hacen desde la consola.

El realm `loans` tiene dos clientes. `loans-web` es la interfaz, un cliente público que usa Authorization Code con PKCE. `loans-api` es el backend, un cliente confidencial que contiene los roles `OFFICER`, `CASHIER` y `SUPERVISOR`.

| Política | Valor |
|---|---|
| Token de acceso | 5 minutos |
| Sesión | 30 minutos de inactividad y 10 horas como máximo |
| Contraseña | 12 caracteres o más, sin claves comunes ni la actual |
| Intentos fallidos | Bloqueo temporal desde el quinto |

La interfaz obtiene el token en el inicio de sesión y lo envía en cada petición. El backend valida la firma, el emisor, la audiencia y el vencimiento, y confirma con Keycloak que la sesión siga activa.

| Tarea en el realm `loans` | Ubicación en la consola |
|---|---|
| Crear un usuario | **Users**, **Add user**, y una contraseña en **Credentials** con **Temporary** activado |
| Asignar un puesto | **Role mapping** del usuario, rol de `loans-api` |
| Suspender una cuenta | Desactivar **Enabled** en el usuario |
| Cambiar el secreto de la API | **Clients**, `loans-api`, **Credentials**. Luego se copia en `.env` y se ejecuta `docker compose up -d` |

Para usar otro dominio se cambian las direcciones del cliente `loans-web`, `KC_HOSTNAME` y `JWT_ISSUER_URI` en `docker-compose.yml`, `KEYCLOAK_URL` en `frontend/src/auth/session.ts` y `connect-src` en `frontend/nginx.conf`. El acceso externo requiere HTTPS.

## 4. API

La API está documentada en Swagger, con los campos, ejemplos y errores de cada operación. Se inicia con el siguiente comando y se consulta en `http://localhost:8082`.

```bash
docker compose --profile docs up -d swagger
docker compose --profile docs stop swagger
```

![Swagger de la API](manual-tecnico/swagger.png)

El servicio es independiente de la aplicación y solo permite consultar. No arranca con el resto del sistema y las peticiones de prueba están deshabilitadas. Su contenido proviene de `docs/openapi.yaml`, que también se puede importar en Postman. Esta sección resume los endpoints.

La ruta base es `/api/v1`. El personal se autentica con `Authorization: Bearer <token>` y el portal no usa sesión. Los importes llevan dos decimales y la tasa es una fracción, por lo que `0.12` equivale al 12 %. Al modificar un recurso se devuelve su `version`. En las tablas, O es oficial, C es cajero y S es supervisor.

### Sesión y personal

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /me` | Nombre y roles de la sesión | O, C, S | 200 `Me` |
| `GET /staff/assignable` | Personas que pueden recibir solicitudes | S | 200 lista de `id` y `displayName` |

### Clientes

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /clients` | Listado paginado, con filtro `search` | O, C, S | 200 página de `Client` |
| `POST /clients` | Registrar | O, S | 201 `Client` |
| `GET /clients/{id}` | Consultar | O, C, S | 200 `Client` |
| `PUT /clients/{id}` | Modificar, requiere `version` | O, S | 200 `Client` |
| `GET /clients/{id}/deletion-preview` | Efecto que tendría la eliminación | S | 200 `DeletionPreview` |
| `DELETE /clients/{id}` | Eliminar | S | 204 |

### Modelos de préstamo

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /products` | Modelos activos | O, S | 200 lista de `Product` |
| `GET /catalog/products` | Todos los modelos | S | 200 lista de `CatalogProduct` |
| `POST /catalog/products` | Crear | S | 201 `CatalogProduct` |
| `PUT /catalog/products/{id}` | Modificar, activar o desactivar, requiere `active` y `version` | S | 200 `CatalogProduct` |

### Solicitudes

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /clients/{id}/applications` | Solicitudes de un cliente, con filtro `status` | O, S | 200 lista de `Application` |
| `POST /clients/{id}/applications` | Registrar | O, S | 201 `Application` |
| `GET /applications/inbox` | Buzón paginado de solicitudes en proceso | O, S | 200 `InboxPage` |
| `GET /applications/{id}` | Consultar | O, S | 200 `Application` |
| `GET /applications/{id}/assignments` | Historial de responsables | O, S | 200 lista de `Assignment` |
| `POST /applications/{id}/take` | Tomar una solicitud sin responsable | O, S | 200 `Application` |
| `POST /applications/{id}/reassign` | Cambiar de responsable | S | 200 `Application` |
| `GET /applications/{id}/applicant` | Datos declarados en el portal | O, S | 200 `Applicant`, o 204 si la registró el personal |
| `POST /applications/{id}/verify` | Vincular con un cliente | O, S | 200 `Application` |
| `POST /applications/{id}/approve` | Aprobar y crear el préstamo | O, S | 200 `Application` |
| `POST /applications/{id}/reject` | Rechazar | O, S | 200 `Application` |

### Préstamos

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /clients/{id}/loans` | Préstamos de un cliente | O, C, S | 200 lista de `LoanSummary` |
| `GET /loans/{id}` | Préstamo con su calendario | O, C, S | 200 `LoanDetail` |

### Cobros

| Método y ruta | Descripción | Puestos | Clave | Respuesta |
|---|---|---|---|---|
| `GET /loans/{id}/payments` | Historial | O, C, S | | 200 lista de `Payment` |
| `POST /loans/{id}/payments/preview` | Calcular un pago sin registrarlo | C | | 200 `PaymentPreview` |
| `POST /loans/{id}/payments` | Registrar un pago | C | Sí | 201 `Payment` |
| `POST /loans/{id}/prepayments/preview` | Calcular un abono a capital | C | | 200 `PrepaymentPreview` |
| `POST /loans/{id}/prepayments` | Registrar un abono a capital | C | Sí | 201 `Payment` |
| `GET /loans/{id}/settlement` | Importe para liquidar hoy | C | | 200 `SettlementQuote` |
| `POST /loans/{id}/settlement` | Liquidar | C | Sí | 201 `Payment` |
| `POST /loans/{id}/payments/{paymentId}/reversal` | Revertir el último pago vigente | S | Sí | 201 `Payment` |

### Portal público

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /public/info` | Nombre, contacto y disponibilidad | 200 `PortalInfo` |
| `GET /public/products` | Modelos activos | 200 lista de `Product` |
| `POST /public/applications` | Enviar una solicitud, requiere `Idempotency-Key` | 201 `trackingCode` |
| `POST /public/applications/status` | Consultar con el código de seguimiento | 200 `status` |

Las operaciones marcadas con clave, y el envío del portal, requieren `Idempotency-Key` con un UUID. Ante un error 5xx o una conexión interrumpida se repite la petición con la misma clave, para no duplicar el pago.

```http
POST /api/v1/loans/9/payments
Idempotency-Key: <UUID>
Content-Type: application/json

{ "amount": 500.00 }
```

```json
{
  "id": 41,
  "loanId": 9,
  "kind": "REGULAR",
  "amount": 500.00,
  "paidAt": "2026-12-30T16:10:05.214Z",
  "receivedBy": "Carlos Pérez",
  "allocations": [
    { "installmentNumber": 1, "interest": 100.00, "principal": 400.00 }
  ],
  "allocationTotals": { "interest": 100.00, "principal": 400.00 },
  "principalBalanceAfter": 9600.00
}
```

### Errores

Los errores de la API usan `application/problem+json`. El campo `code` identifica la causa y `errors` detalla los campos inválidos.

```json
{
  "title": "El pago supera el máximo aceptado",
  "status": 422,
  "detail": "El máximo aceptado es Q888.49",
  "code": "PAYMENT_EXCEEDS_MAXIMUM"
}
```

| Estado | Significado |
|---|---|
| 400 | Datos inválidos o falta la clave de idempotencia |
| 401 y 403 | Sesión no válida o puesto sin permiso |
| 404 | El recurso no existe |
| 409 | El registro cambió, ya fue procesado o la clave se usó con otros datos |
| 422 | Se incumple una regla de negocio |
| 429 | Demasiadas peticiones desde la misma IP |
| 500, 502 y 503 | Falla interna o servicio no disponible |

## 5. Copias de seguridad

Se respaldan las dos bases de datos y el archivo `.env`. En Git Bash se ejecuta antes `export MSYS_NO_PATHCONV=1`.

```bash
docker compose exec db bash -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -C -b -Q "BACKUP DATABASE loans TO DISK = N'"'"'/var/opt/mssql/data/loans.bak'"'"' WITH INIT, COMPRESSION, CHECKSUM"'
docker compose cp db:/var/opt/mssql/data/loans.bak ./loans.bak

docker compose exec -T keycloak-db pg_dump -U keycloak -d keycloak -Fc > keycloak.dump
```

La restauración reemplaza los datos actuales.

```bash
docker compose stop frontend backend keycloak

docker compose cp ./loans.bak db:/var/opt/mssql/data/loans.bak
docker compose exec db bash -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -C -b -Q "ALTER DATABASE loans SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
  RESTORE DATABASE loans FROM DISK = N'"'"'/var/opt/mssql/data/loans.bak'"'"' WITH REPLACE;
  ALTER DATABASE loans SET MULTI_USER"'

docker compose exec -T keycloak-db pg_restore -U keycloak -d keycloak --clean --if-exists < keycloak.dump

docker compose up -d
```

En un servidor nuevo, antes del último comando se vuelven a vincular los usuarios con `sa`.

```sql
USE loans;
ALTER USER loans_app WITH LOGIN = loans_app;
ALTER USER loans_migrator WITH LOGIN = loans_migrator;
```

## 6. Mantenimiento

**Base de datos.** Los cambios se agregan como un script nuevo en `backend/src/main/resources/db/migration`, con el número siguiente. Un script ya aplicado no se modifica, porque Flyway detiene el arranque. Una tabla nueva debe incluir los permisos de `loans_app`.

**Endpoints.** Se definen en `docs/openapi.yaml`, de donde los toma Swagger, se crean en el controlador del módulo y se autorizan en `SecurityConfig`. Una ruta sin autorización declarada responde con un 403.

**Dependencias.** Spring Boot fija casi todas las versiones del backend desde `backend/pom.xml`. En el frontend se cambian en `package.json` y se ejecuta `pnpm install`.

**Contraseñas de la base.** `DB_APP_PASSWORD` y `DB_MIGRATOR_PASSWORD` se cambian en `.env` y se aplican con `docker compose up -d`.

**Registros.** El backend escribe el resultado de cada operación con el identificador del usuario y del recurso, sin datos personales. `docker compose logs backend | grep "result="` muestra las operaciones y `grep "Error no controlado"` las fallas.

**Versiones.** El repositorio usa Gitflow, con `main` para las versiones publicadas, `develop` para la integración y ramas `feature/` para los cambios.

## 7. Solución de problemas

| Síntoma | Corrección |
|---|---|
| Keycloak no arranca y registra `invalidPassword` | Usar una `KC_ADMIN_PASSWORD` de 12 caracteres o más que no sea común |
| Error 503 `IDENTITY_UNAVAILABLE` | Revisar que Keycloak esté activo y que `KC_API_CLIENT_SECRET` coincida |
| Error 502 | Ejecutar `docker compose restart frontend` |
| El backend no arranca y menciona Flyway | Restaurar el script modificado y agregar el cambio en uno nuevo |
| SQL Server se detiene | Asignar al menos 6 GB a Docker |
| La construcción no descarga dependencias | Usar una red que no intercepte TLS ni bloquee Maven Central o npm |
