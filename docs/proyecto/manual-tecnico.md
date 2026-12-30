# Manual técnico

Este manual explica cómo ejecutar, configurar y mantener el sistema de gestión de préstamos. Está dirigido a quien administra el ambiente o continúa el desarrollo.

| Sección | Contenido |
|---|---|
| [1](#1-ejecución) | Requisitos y arranque |
| [2](#2-docker-compose) | Servicios, redes, volúmenes y variables |
| [3](#3-imágenes-de-docker) | Imágenes utilizadas y construcción |
| [4](#4-keycloak) | Configuración y administración de la identidad |
| [5](#5-api) | Endpoints, respuestas y errores |
| [6](#6-base-de-datos) | Usuarios, migraciones y copias de seguridad |
| [7](#7-mantenimiento) | Tareas habituales y cambios en el código |
| [8](#8-solución-de-problemas) | Fallas conocidas y su corrección |

## 1. Ejecución

### Requisitos

Se necesita Docker con Compose 2.17 o posterior y al menos 6 GB de memoria asignada, ya que SQL Server requiere 2 GB por sí solo. Los puertos 3000, 8081 y 1433 deben estar libres. Java y Node solo hacen falta para desarrollar fuera de los contenedores.

### Primer arranque

El archivo `.env` contiene las contraseñas del ambiente y no se guarda en el repositorio. El siguiente script lo crea con valores aleatorios. En Windows se ejecuta desde Git Bash.

```bash
bash .github/scripts/create-env.sh
docker compose up --build -d
```

También se puede copiar `.env.example` como `.env` y completarlo con las reglas de la sección 2. La primera construcción tarda varios minutos porque descarga las imágenes y las dependencias. El avance se consulta con `docker compose ps`, y el sistema está listo cuando el servicio `frontend` aparece en ejecución.

| Dirección | Uso |
|---|---|
| `http://localhost:3000` | Aplicación del personal |
| `http://localhost:3000/solicitar` | Solicitud en el portal público |
| `http://localhost:3000/seguimiento` | Consulta de una solicitud |
| `http://localhost:3000/api/v1` | API |
| `http://localhost:8081/admin` | Consola de Keycloak |
| `localhost,1433` | SQL Server, base `loans` |

Se debe usar `localhost` y no `127.0.0.1`, porque Keycloak solo acepta las direcciones de retorno registradas. Los puertos se publican únicamente en el equipo local.

El ambiente incluye los usuarios `officer`, `cashier` y `supervisor`. Sus contraseñas están en las variables `DEMO_OFFICER_PASSWORD`, `DEMO_CASHIER_PASSWORD` y `DEMO_SUPERVISOR_PASSWORD` del archivo `.env`.

### Operación diaria

```bash
docker compose ps                  # estado de los servicios
docker compose logs -f backend     # registros en vivo
docker compose stop                # detener
docker compose start               # reanudar
docker compose up --build -d       # aplicar cambios de código o configuración
docker compose down                # eliminar los contenedores y conservar los datos
```

El comando `docker compose down -v` elimina también las bases de datos y los usuarios. Solo se debe usar para comenzar desde cero.

### Desarrollo local

Para programar conviene ejecutar en contenedores solo la base de datos y Keycloak, y levantar el backend y el frontend en el equipo. Se necesita JDK 17, Node 24.15 o 26 y pnpm 11.3.0. Si el sistema completo está en marcha, primero se detienen `backend` y `frontend`.

```bash
docker compose up -d db db-init keycloak

set -a; . ./.env; set +a
export DB_URL='jdbc:sqlserver://localhost:1433;databaseName=loans;encrypt=true;trustServerCertificate=true'
export JWT_ISSUER_URI=http://localhost:8081/realms/loans
export JWT_JWK_SET_URI=http://localhost:8081/realms/loans/protocol/openid-connect/certs
export JWT_INTROSPECTION_URI=http://localhost:8081/realms/loans/protocol/openid-connect/token/introspect
export JWT_AUDIENCE=loans-api DEMO_DATA=true
cd backend && ./mvnw spring-boot:run
```

En otra terminal se levanta la interfaz. Vite usa el puerto 3000 y reenvía `/api` al backend en el 8080.

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

## 2. Docker Compose

El archivo `docker-compose.yml` define seis servicios. Cinco permanecen en ejecución y `db-init` termina después de preparar la base de datos.

| Servicio | Función | Puerto local | Redes |
|---|---|---|---|
| `db` | SQL Server 2022 | 1433 | `data` |
| `db-init` | Crea la base `loans` y sus usuarios | | `data` |
| `keycloak-db` | PostgreSQL de Keycloak | | `identity-data` |
| `keycloak` | Servidor de identidad | 8081 | `identity`, `identity-data` |
| `backend` | API en Spring Boot | | `web`, `identity`, `data` |
| `frontend` | Nginx con la interfaz compilada | 3000 | `web` |

### Orden de arranque

Compose espera a que cada servicio esté disponible antes de iniciar el siguiente, con base en su healthcheck. `db-init` comienza cuando SQL Server acepta consultas, y el backend cuando `db-init` termina correctamente. Keycloak espera a PostgreSQL, y el frontend espera al backend y a Keycloak.

El backend aplica las migraciones al iniciar. Si una falla, el servicio no queda disponible y el frontend no arranca, lo que evita operar con una estructura incompleta.

### Redes y permisos

Las cuatro redes limitan la comunicación entre servicios. Nginx solo alcanza al backend, Keycloak no tiene acceso a SQL Server y el backend no puede conectarse a la base de datos de Keycloak.

Los contenedores se ejecutan sin privilegios de administrador, sin capacidades de Linux y con la escalada de privilegios deshabilitada. SQL Server conserva la capacidad `NET_BIND_SERVICE` porque su ejecutable la exige para arrancar.

### Volúmenes

`db-data` guarda los archivos de SQL Server y `keycloak-data` los de PostgreSQL. Los demás servicios no almacenan información, por lo que se pueden recrear sin pérdida. Los archivos de configuración de Keycloak y el script inicial de la base de datos se montan en modo de solo lectura.

### Variables de entorno

Los valores admiten letras, números, punto, guion y guion bajo.

| Variable | Uso | Regla |
|---|---|---|
| `MSSQL_SA_PASSWORD` | Administrador de SQL Server | 8 caracteres o más, de tres tipos distintos |
| `DB_MIGRATOR_PASSWORD` | Usuario que aplica migraciones | Igual a la anterior |
| `DB_APP_PASSWORD` | Usuario de la aplicación | Igual a la anterior |
| `KC_DB_PASSWORD` | Base de datos de Keycloak | Obligatoria |
| `KC_ADMIN_USERNAME` | Administrador de Keycloak | Obligatoria |
| `KC_ADMIN_PASSWORD` | Contraseña del administrador | 12 caracteres o más, distinta del usuario y fuera de la lista de claves comunes |
| `KC_API_CLIENT_SECRET` | Secreto del backend en Keycloak | 32 caracteres aleatorios o más |
| `DEMO_*_PASSWORD` | Usuarios de demostración | Igual a `KC_ADMIN_PASSWORD` |
| `PORTAL_ENTITY_NAME` | Nombre que muestra el portal | Opcional |
| `PORTAL_CONTACT_PHONE`, `PORTAL_CONTACT_EMAIL` | Contacto que muestra el portal | Opcionales |
| `PORTAL_MAX_PENDING` | Solicitudes del portal sin atender a partir de las cuales deja de recibir | De 1 a 100000, 500 por defecto |

La variable `DEMO_DATA` del servicio `backend` carga clientes, solicitudes y préstamos ficticios. Para un ambiente sin esos datos se cambia a `"false"` antes del primer arranque, ya que desactivarla después no elimina lo que ya se cargó.

## 3. Imágenes de Docker

Todas las imágenes están fijadas por versión y por su resumen `sha256`. Así, una construcción posterior utiliza exactamente el mismo contenido aunque la etiqueta se vuelva a publicar.

| Uso | Imagen | Versión |
|---|---|---|
| Base de datos y `db-init` | `mcr.microsoft.com/mssql/server` | `2022-CU28-GDR1-ubuntu-22.04` |
| Identidad | `docker.io/keycloak/keycloak` | `26.8.4` |
| Base de datos de identidad | `docker.io/library/postgres` | `17.12-alpine3.25` |
| Construcción del backend | `docker.io/library/maven` | `3.10.3-eclipse-temurin-17` |
| Ejecución del backend | `docker.io/library/eclipse-temurin` | `17.0.21.1_2-jre-resolute` |
| Construcción del frontend | `docker.io/library/node` | `26.15.1-alpine3.25` |
| Ejecución del frontend | `docker.io/nginxinc/nginx-unprivileged` | `1.30.6-alpine3.24` |

SQL Server solo publica su imagen para `amd64`. En equipos con procesador ARM se ejecuta por emulación y con menor rendimiento.

### Imagen del backend

Se construye en dos etapas. La primera compila el proyecto con Maven y conserva las dependencias en una caché para acelerar las siguientes construcciones. La segunda parte de una imagen que solo incluye el entorno de ejecución de Java, copia el archivo JAR y lo ejecuta con el usuario `10001`. El código fuente y Maven no llegan a la imagen final, que ocupa alrededor de 370 MB.

### Imagen del frontend

La primera etapa instala pnpm, verifica su suma de comprobación, instala las dependencias según `pnpm-lock.yaml` y compila la interfaz. La segunda copia los archivos resultantes a Nginx, que se ejecuta sin privilegios y escucha en el puerto 8080 del contenedor. Ocupa alrededor de 63 MB.

Nginx entrega la interfaz y reenvía `/api` al backend. También define las cabeceras de seguridad y los límites de la siguiente tabla, que se aplican por dirección IP.

| Ruta | Límite sostenido | Ráfaga | Tamaño máximo |
|---|---|---|---|
| `/api/` | 20 por segundo | 40 | 64 KB |
| `/api/v1/public/` | 5 por segundo | 20 | 1 KB |
| `/api/v1/public/applications` | 3 por minuto | 10 | 8 KB |
| `/api/v1/public/applications/status` | 10 por minuto | 20 | 1 KB |

### Actualización de una imagen

Se consulta el resumen de la versión nueva y se reemplazan la etiqueta y el resumen en todos los archivos donde aparecen.

```bash
docker buildx imagetools inspect docker.io/library/postgres:ETIQUETA
grep -rn '@sha256:' docker-compose.yml backend/Dockerfile frontend/Dockerfile
docker compose build --pull
docker compose up -d
```

Antes de actualizar SQL Server, PostgreSQL o Keycloak se debe hacer una copia de seguridad, porque pueden modificar el formato de sus datos. Un cambio de versión mayor de PostgreSQL requiere exportar la base y restaurarla en un volumen nuevo. Al actualizar Keycloak se deben revisar las pantallas de acceso y de cambio de contraseña, ya que el tema propio hereda sus plantillas.

## 4. Keycloak

### Importación inicial

La configuración está en `infra/keycloak`. Keycloak la importa la primera vez que arranca y después la conserva en PostgreSQL. Un cambio posterior en esos archivos no modifica un ambiente existente, donde se debe aplicar desde la consola.

| Archivo | Contenido |
|---|---|
| `loans-realm.json` | Realm de la aplicación, con clientes, roles, políticas y usuarios de demostración |
| `master-realm.json` | Políticas de seguridad para la administración de Keycloak |
| `password-blacklists` | Lista de contraseñas comunes que se rechazan |
| `themes/prestamos` | Diseño y textos en español de la pantalla de acceso |

### Realm y clientes

El realm `loans` contiene dos clientes de la aplicación.

| Parámetro | `loans-web` | `loans-api` |
|---|---|---|
| Representa a | La interfaz | El backend |
| Tipo | Público | Confidencial, con secreto |
| Flujo habilitado | Authorization Code con PKCE `S256` | Ninguno, solo consulta sesiones |
| Dirección de retorno | `http://localhost:3000/` | |
| Origen permitido | `http://localhost:3000` | |
| Roles | | `OFFICER`, `CASHIER`, `SUPERVISOR` |

El cliente `loans-web` incluye un mapper que agrega `loans-api` a la audiencia del token. El backend rechaza los tokens que no la tienen.

| Política del realm | Valor |
|---|---|
| Token de acceso | 5 minutos |
| Inactividad de la sesión | 30 minutos |
| Duración máxima de la sesión | 10 horas |
| Contraseña | 12 caracteres o más, distinta del usuario, de la actual y de las claves comunes |
| Bloqueo por intentos | Desde el quinto fallo, con espera de 1 a 15 minutos |
| Registro y recuperación de contraseña | Deshabilitados |
| Historial de eventos de acceso | 30 días |

### Inicio de sesión

La interfaz redirige a Keycloak con un desafío PKCE y Keycloak devuelve un código de un solo uso. La interfaz lo intercambia por los tokens, que mantiene en memoria, y envía el token de acceso en cada petición con la cabecera `Authorization`. Lo renueva cuando le quedan menos de 30 segundos.

El backend valida la firma, el emisor, la audiencia y el vencimiento. Después consulta el endpoint de introspección con el secreto de `loans-api` para confirmar que la sesión sigue activa y obtener los roles vigentes. La consulta tiene un límite de 2 segundos y, si no hay respuesta, la petición termina con un 503.

### Administración de usuarios

La consola está en `http://localhost:8081/admin` y se ingresa con `KC_ADMIN_USERNAME` y `KC_ADMIN_PASSWORD`. Las siguientes tareas se realizan con el realm `loans` seleccionado.

| Tarea | Procedimiento |
|---|---|
| Crear un usuario | En **Users**, **Add user**, con correo, nombre y apellido. En **Credentials** se asigna una contraseña con **Temporary** activado |
| Asignar un puesto | En **Role mapping** del usuario, agregar el rol de `loans-api` |
| Restablecer una contraseña | En **Credentials**, **Reset password**, con **Temporary** activado |
| Suspender una cuenta | En el detalle del usuario, desactivar **Enabled** |
| Cerrar sesiones | En **Sessions** del usuario, **Sign out** |
| Revisar accesos | En **Events**, por usuario o tipo de evento |

El usuario debe reemplazar la contraseña temporal en su primer ingreso. Un rol retirado deja de funcionar en la siguiente petición, y uno nuevo se aplica al renovar el token o al volver a ingresar. Se recomienda suspender las cuentas en lugar de eliminarlas, porque sus operaciones quedan asociadas al identificador de Keycloak.

### Cambio del secreto de la API

El secreto se genera de nuevo en **Clients**, `loans-api`, **Credentials**. Después se copia en `KC_API_CLIENT_SECRET` y se ejecuta `docker compose up -d`. Entre ambos pasos la API responde con un 503, por lo que conviene hacerlo fuera del horario de atención.

### Cambio de dirección

La configuración usa direcciones de `localhost`. Para publicar el sistema en otro dominio se modifican los siguientes valores de forma coordinada.

| Lugar | Valor |
|---|---|
| Cliente `loans-web` en Keycloak | Direcciones de retorno, de cierre de sesión y orígenes permitidos |
| `KC_HOSTNAME` en `docker-compose.yml` | Dirección pública de Keycloak |
| `JWT_ISSUER_URI` en `docker-compose.yml` | Dirección pública de Keycloak con `/realms/loans` |
| `KEYCLOAK_URL` en `frontend/src/auth/session.ts` | Dirección pública de Keycloak |
| `connect-src` en `frontend/nginx.conf` | Origen público de Keycloak |

Las direcciones públicas deben usar HTTPS, porque Keycloak lo exige para cualquier acceso externo. `JWT_JWK_SET_URI` y `JWT_INTROSPECTION_URI` son internas y no cambian. Fuera de un equipo local, Keycloak se inicia con el comando `start`, que corresponde a su modo de producción.

## 5. API

### Convenciones

La ruta base es `/api/v1`. Los cuerpos se envían y reciben en JSON con codificación UTF-8, y un campo desconocido produce un error. Los endpoints del personal requieren `Authorization: Bearer <token>`, y los que comienzan con `/public` no usan sesión.

Los importes son números con dos decimales y la tasa es una fracción anual, por lo que `0.12` equivale al 12 %. Las fechas usan el formato `2026-12-30` y los instantes se expresan en UTC. Los campos sin valor se omiten de la respuesta.

Los listados paginados reciben `page`, que comienza en 0, y `size`, de 1 a 100 con 20 por defecto. Los recursos que se editan incluyen `version`, que se debe devolver al modificar. Si no coincide, la respuesta es un 409.

Los cobros, los reversos y el envío del portal requieren la cabecera `Idempotency-Key` con un UUID. Repetir la petición con la misma clave y los mismos datos devuelve el resultado original.

En las siguientes tablas O corresponde a oficial, C a cajero y S a supervisor. La especificación OpenAPI completa está en `docs/openapi.yaml` y se puede abrir con Swagger Editor o importar en Postman.

### Usuario y personal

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

| Campo de `Client` | Tipo | Regla |
|---|---|---|
| `documentType` | Texto | `DPI` o `PASSPORT` |
| `documentNumber` | Texto | Hasta 20 caracteres, único entre clientes activos |
| `firstName`, `lastName` | Texto | Hasta 100 caracteres |
| `birthDate` | Fecha | 18 años cumplidos |
| `address` | Texto | Hasta 250 caracteres |
| `email` | Texto | Correo válido, hasta 254 caracteres |
| `phone` | Texto | De 8 a 15 dígitos, con `+` opcional |
| `nit` | Texto | Opcional, hasta 15 caracteres |

La respuesta agrega `id` y `version`. En `DeletionPreview`, el campo `outcome` vale `PHYSICAL` si se borra, `LOGICAL` si se oculta y conserva su historial, y `BLOCKED` si tiene saldo pendiente.

```http
POST /api/v1/clients
Content-Type: application/json

{
  "documentType": "DPI",
  "documentNumber": "9999000010101",
  "firstName": "Ana",
  "lastName": "Ejemplo",
  "birthDate": "1990-05-14",
  "address": "Zona 1, Guatemala",
  "email": "ana@example.com",
  "phone": "55550101"
}
```

### Modelos de préstamo

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /products` | Modelos activos | O, S | 200 lista de `Product` |
| `GET /catalog/products` | Todos los modelos | S | 200 lista de `CatalogProduct` |
| `POST /catalog/products` | Crear | S | 201 `CatalogProduct` |
| `PUT /catalog/products/{id}` | Modificar, activar o desactivar, requiere `active` y `version` | S | 200 `CatalogProduct` |

```json
{
  "id": 1,
  "name": "Préstamo personal",
  "annualRate": 0.12,
  "minAmount": 1000.00,
  "maxAmount": 100000.00,
  "minTerm": 6,
  "maxTerm": 60
}
```

`CatalogProduct` agrega `active` y `version`. La tasa debe ser mayor que 0 y como máximo 1, y el plazo está entre 1 y 360 meses.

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

| Operación | Cuerpo |
|---|---|
| Registrar | `productId`, `requestedAmount`, `requestedTerm`, `purpose`, `monthlyIncome`, `occupation` y `notes` opcional |
| Tomar | `version` |
| Reasignar | `assigneeId`, `reason`, `version` |
| Vincular | `clientId`, `version` |
| Aprobar | `approvedAmount`, `approvedTerm`, `version` y `comment` opcional |
| Rechazar | `reason`, `version` |

El buzón admite los filtros `assignment` (`ALL`, `UNASSIGNED`, `ASSIGNED`, `MINE`) y `productId`. Se ordena con `sort` (`CREATED`, `ID`, `CLIENT`, `PRODUCT`, `AMOUNT`, `ASSIGNEE`) y `direction` (`ASC`, `DESC`). La respuesta incluye los totales de cada filtro en `counts`.

Vincular, aprobar y rechazar solo está permitido a la persona responsable. Una solicitud aprobada devuelve el préstamo creado en `loanId`.

```http
POST /api/v1/applications/15/approve
Content-Type: application/json

{ "approvedAmount": 10000.00, "approvedTerm": 12, "version": 1 }
```

```json
{
  "id": 15,
  "clientId": 8,
  "verified": true,
  "status": "APPROVED",
  "version": 2,
  "productId": 1,
  "productName": "Préstamo personal",
  "annualRate": 0.12,
  "minAmount": 1000.00,
  "minTerm": 6,
  "maxTerm": 60,
  "requestedAmount": 10000.00,
  "requestedTerm": 12,
  "purpose": "Remodelación",
  "monthlyIncome": 8000.00,
  "occupation": "Contadora",
  "createdAt": "2026-12-30T15:02:11.350Z",
  "assignedTo": "Ana Morales",
  "assignedAt": "2026-12-30T15:05:40.120Z",
  "assignedToMe": true,
  "decidedBy": "Ana Morales",
  "decidedAt": "2026-12-30T15:20:31.482Z",
  "approvedAmount": 10000.00,
  "approvedTerm": 12,
  "loanId": 9
}
```

### Préstamos

| Método y ruta | Descripción | Puestos | Respuesta |
|---|---|---|---|
| `GET /clients/{id}/loans` | Préstamos de un cliente | O, C, S | 200 lista de `LoanSummary` |
| `GET /loans/{id}` | Préstamo con su calendario | O, C, S | 200 `LoanDetail` |

| Campo de `LoanSummary` | Significado |
|---|---|
| `principal`, `annualRate`, `termMonths`, `installmentAmount` | Condiciones del préstamo |
| `status` | `ACTIVE` o `PAID_OFF` |
| `paymentCondition` | `CURRENT` u `OVERDUE`, ausente si está pagado |
| `principalBalance` | Capital que falta por pagar |
| `overdueAmount` | Total de las cuotas vencidas |
| `dueToday` | Lo vencido más la cuota que vence hoy |
| `totalScheduledPending` | Capital e interés de todas las cuotas sin pagar |
| `maxPayable` | Máximo que acepta un pago normal |
| `principalPrepaid` | Capital recibido en abonos vigentes |
| `nextInstallment` | Próxima cuota sin pagar |

`LoanDetail` agrega `schedule`, con las cuotas, y `scheduleTotals`, con sus sumas. El siguiente ejemplo muestra una cuota con un pago parcial.

```json
{
  "number": 1,
  "dueDate": "2027-01-30",
  "principalDue": 788.49,
  "interestDue": 100.00,
  "principalPaid": 400.00,
  "interestPaid": 100.00,
  "interestWaived": 0.00,
  "totalDue": 888.49,
  "pendingAmount": 388.49,
  "status": "PARTIAL"
}
```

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

Los cobros reciben `amount` y el reverso recibe `reason`. En la liquidación, `amount` debe coincidir con el importe consultado. Si cambió, se responde con un 409 y se debe consultar de nuevo.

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

El campo `kind` vale `REGULAR` en un pago, `PRINCIPAL` en un abono y `SETTLEMENT` en una liquidación. Un pago revertido incluye `reversal`, con la fecha, la persona, el motivo y el saldo resultante.

### Portal público

| Método y ruta | Descripción | Respuesta |
|---|---|---|
| `GET /public/info` | Nombre, contacto y disponibilidad | 200 `PortalInfo` |
| `GET /public/products` | Modelos activos | 200 lista de `Product` |
| `POST /public/applications` | Enviar una solicitud, requiere `Idempotency-Key` | 201 `trackingCode` |
| `POST /public/applications/status` | Consultar con el código de seguimiento | 200 `status` |

El envío combina los campos del cliente con los de la solicitud, sin `notes`. El código se entrega una sola vez y tiene la forma `7K3M-9QWX-2ABC-D4EF-5GHJ-6NPR-8T`. La consulta usa POST para que el código no quede en los registros de direcciones, y devuelve `RECEIVED`, `IN_REVIEW`, `APPROVED` o `REJECTED`.

### Errores

Los errores usan el formato `application/problem+json`. El campo `code` es estable y es el que debe interpretar un cliente de la API. `errors` aparece cuando el problema corresponde a campos concretos.

```json
{
  "title": "La petición no es válida",
  "status": 400,
  "detail": "La petición no es válida",
  "code": "VALIDATION_ERROR",
  "errors": [
    { "field": "trackingCode", "message": "no debe estar vacío" }
  ]
}
```

| Estado | Código | Causa |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Datos ausentes, con formato incorrecto o desconocidos |
| 400 | `IDEMPOTENCY_KEY_REQUIRED` | Falta la cabecera `Idempotency-Key` |
| 401 | `UNAUTHENTICATED` | Token ausente, vencido o de una sesión cerrada |
| 403 | `FORBIDDEN` | El puesto no permite la operación o la ruta no existe |
| 404 | `NOT_FOUND` | El recurso o el código de seguimiento no existe |
| 405 | `METHOD_NOT_ALLOWED` | Método no permitido |
| 406 | `NOT_ACCEPTABLE` | Formato de respuesta no disponible |
| 409 | `DUPLICATE_DOCUMENT` | El documento pertenece a otro cliente activo |
| 409 | `VERSION_CONFLICT` | El registro cambió o la operación coincidió con otra |
| 409 | `CLIENT_HAS_BALANCE` | El cliente a eliminar tiene saldo |
| 409 | `DUPLICATE_PRODUCT_NAME` | Ya existe un modelo con ese nombre |
| 409 | `APPLICATION_ALREADY_ASSIGNED` | La solicitud ya tiene responsable |
| 409 | `APPLICATION_ALREADY_DECIDED` | La solicitud ya fue aprobada o rechazada |
| 409 | `NOT_ASSIGNEE` | La operación corresponde a la persona responsable |
| 409 | `ALREADY_VERIFIED` | La solicitud ya está vinculada |
| 409 | `IDEMPOTENCY_KEY_REUSED` | La clave se usó con otros datos |
| 409 | `PAYMENT_ALREADY_REVERSED` | El pago ya fue revertido |
| 409 | `NOT_LAST_PAYMENT` | Existe un pago vigente posterior |
| 409 | `SETTLEMENT_AMOUNT_CHANGED` | El importe de liquidación cambió |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | El cuerpo no es JSON |
| 422 | `OUT_OF_PRODUCT_LIMITS` | Monto o plazo fuera de los límites |
| 422 | `TOO_MANY_OPEN_APPLICATIONS` | El cliente ya tiene cinco solicitudes en proceso |
| 422 | `PRODUCT_INACTIVE` | El modelo está desactivado |
| 422 | `APPLICANT_NOT_VERIFIED` | Falta vincular la solicitud del portal |
| 422 | `PAYMENT_EXCEEDS_MAXIMUM` | El pago supera `maxPayable` |
| 422 | `LOAN_NOT_ACTIVE` | El préstamo está pagado |
| 422 | `SETTLEMENT_NOT_APPLICABLE` | No hay cuotas posteriores que liquidar |
| 422 | `PREPAYMENT_NOT_ALLOWED` | El préstamo no cumple las condiciones del abono |
| 422 | `PREPAYMENT_EXCEEDS_BALANCE` | El abono cubre o supera el saldo |
| 500 | `INTERNAL_ERROR` | Error inesperado |
| 503 | `IDENTITY_UNAVAILABLE` | Keycloak no respondió |
| 503 | `PORTAL_FULL` | El portal alcanzó el máximo de solicitudes sin atender |
| 503 | `INTERNAL_ERROR` | El envío del portal quedó sin confirmar |

Nginx puede responder además con 413 si el cuerpo supera el tamaño permitido, 429 si se excede el límite de peticiones y 502 si el backend no está disponible. Esas respuestas no siguen el formato anterior.

Ante un 500, un 502 o una conexión interrumpida durante un cobro, el cliente debe repetir la petición con la misma `Idempotency-Key`. Con una clave nueva podría duplicar el pago.

## 6. Base de datos

### Usuarios

| Usuario | Uso | Permisos |
|---|---|---|
| `sa` | Administración y copias de seguridad | Administrador |
| `loans_migrator` | Migraciones | Propietario de la base `loans` |
| `loans_app` | Aplicación | Lectura general y escritura por tabla, sin modificar ni borrar pagos |

### Migraciones

Flyway aplica al iniciar el backend los scripts de `backend/src/main/resources/db/migration` y registra los ejecutados en `flyway_schema_history`. Los datos de demostración tienen su propio historial en `flyway_demo_history`.

Un cambio de estructura se agrega en un archivo nuevo con el siguiente número, por ejemplo `V9__descripcion.sql`. Un script ya aplicado no se modifica, porque Flyway compara su suma de comprobación y detiene el arranque si cambió. Una tabla nueva debe incluir sus permisos `GRANT` para `loans_app`, y las entidades se actualizan en la misma versión porque Hibernate valida la estructura al iniciar.

Para revisar qué migraciones se aplicaron se consulta el historial.

```sql
SELECT version, description, installed_on, success
FROM flyway_schema_history
ORDER BY installed_rank;
```

### Copia de seguridad

Se deben respaldar las dos bases de datos y conservar una copia del archivo `.env` en un almacén de secretos. Los comandos se ejecutan desde la raíz del proyecto en Git Bash o Linux, con los servicios en marcha. En Git Bash se ejecuta antes `export MSYS_NO_PATHCONV=1`, para que no altere las rutas del contenedor.

```bash
docker compose exec db bash -c 'SQLCMDPASSWORD="$MSSQL_SA_PASSWORD" /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -C -b -Q "BACKUP DATABASE loans TO DISK = N'"'"'/var/opt/mssql/data/loans.bak'"'"' WITH INIT, COMPRESSION, CHECKSUM"'
docker compose cp db:/var/opt/mssql/data/loans.bak ./loans.bak

docker compose exec -T keycloak-db pg_dump -U keycloak -d keycloak -Fc > keycloak.dump
```

Los archivos contienen datos personales y se deben guardar cifrados y fuera del equipo. Cada copia reemplaza a la anterior dentro del contenedor, por lo que conviene agregar la fecha al nombre del archivo copiado.

### Restauración

La restauración reemplaza los datos actuales. Primero se detienen los servicios que usan cada base.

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

Si la copia proviene de otro servidor, los usuarios de la base quedan desvinculados de sus inicios de sesión y la aplicación no puede conectarse. Se corrige con el usuario `sa` antes de iniciar el backend.

```sql
USE loans;
ALTER USER loans_app WITH LOGIN = loans_app;
ALTER USER loans_migrator WITH LOGIN = loans_migrator;
```

### Eliminación de datos de una solicitud del portal

Los datos de una solicitud rechazada que nunca se vinculó con un cliente no se pueden eliminar desde la aplicación. Si la persona lo solicita y se comprobó su identidad, se borran con el usuario `loans_migrator`. El bloque valida las condiciones y no modifica nada si alguna falla.

```sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @application_id BIGINT = 0; -- número de la solicitud

BEGIN TRY
    BEGIN TRANSACTION;

    IF NOT EXISTS (
        SELECT 1
        FROM loan_application a WITH (UPDLOCK, HOLDLOCK)
        JOIN applicant p ON p.application_id = a.id
        WHERE a.id = @application_id AND a.status = 'REJECTED' AND a.client_id IS NULL AND p.verified_by IS NULL)
        THROW 50001, N'La solicitud no existe, no está rechazada, está vinculada o no es del portal', 1;

    DELETE FROM application_assignment WHERE application_id = @application_id;

    DELETE FROM applicant WHERE application_id = @application_id;
    IF @@ROWCOUNT <> 1
        THROW 50002, N'No se borró exactamente una fila de applicant', 1;

    DELETE FROM loan_application WHERE id = @application_id AND status = 'REJECTED' AND client_id IS NULL;
    IF @@ROWCOUNT <> 1
        THROW 50003, N'No se borró exactamente una fila de loan_application', 1;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

Las copias de seguridad anteriores conservan esos datos. Si se restaura una de ellas, se debe repetir el borrado.

## 7. Mantenimiento

### Registros

Todos los servicios escriben en la salida estándar y se consultan con `docker compose logs`. El backend registra las aprobaciones, rechazos, asignaciones, verificaciones, cobros, reversos, cambios de modelos, eliminaciones y accesos rechazados. Cada línea incluye el resultado y los identificadores del usuario y del recurso, sin nombres ni documentos.

```bash
docker compose logs --since 24h backend | grep "result="
docker compose logs --since 24h backend | grep "Error no controlado"
```

En un cobro, `REGISTERED` indica una operación nueva y `REPLAYED` un reintento que devolvió el resultado original.

### Cambio de contraseñas

| Contraseña | Procedimiento |
|---|---|
| `DB_APP_PASSWORD`, `DB_MIGRATOR_PASSWORD` | Cambiarla en `.env` y ejecutar `docker compose up -d`. El servicio `db-init` la actualiza en SQL Server |
| `MSSQL_SA_PASSWORD` | Cambiarla en SQL Server con `ALTER LOGIN sa WITH PASSWORD`, luego en `.env`, y ejecutar `docker compose up -d` |
| `KC_DB_PASSWORD` | Cambiarla en PostgreSQL con `ALTER USER keycloak WITH PASSWORD`, luego en `.env`, y ejecutar `docker compose up -d` |
| Administrador de Keycloak y personal | Desde la consola de Keycloak |

### Estructura del código

| Carpeta | Contenido |
|---|---|
| `backend/src/main/java/com/prestamos` | Módulos `clients`, `applications`, `loans`, `payments`, `security` y `shared` |
| `backend/src/main/resources/db` | Migraciones y datos de demostración |
| `frontend/src` | Interfaz del personal, y el portal en `portal` |
| `infra` | Configuración de Keycloak y script inicial de la base de datos |
| `docs/openapi.yaml` | Contrato de la API |

Los módulos de negocio se dividen en `api`, `application`, `domain` y `persistence`. Una regla de cálculo va en `domain`, la coordinación y la transacción en `application`, y las consultas y los bloqueos en `persistence`.

### Agregar un endpoint

Primero se define en `docs/openapi.yaml`. Después se crea el método en el controlador del módulo y se declara la ruta con sus puestos en `SecurityConfig`. Este último paso es obligatorio, porque toda ruta sin una regla explícita responde con un 403. Si la operación modifica saldos, debe bloquear los registros en el orden establecido, que es clave de idempotencia, cliente y después solicitud o préstamo.

Un error de negocio nuevo se agrega en `ErrorCode` con su estado y su título, y la interfaz lo interpreta por ese código.

### Actualizar dependencias

Spring Boot determina la versión de casi todas las librerías del backend, por lo que basta con cambiar la suya en `backend/pom.xml`. En el frontend se modifica la versión exacta en `package.json` y se ejecuta `pnpm install` para actualizar `pnpm-lock.yaml`. Después se reconstruyen las imágenes con `docker compose up --build -d`.

`keycloak-js` tiene un ciclo de versiones propio y no necesita coincidir con la del servidor.

### Control de versiones

El repositorio sigue Gitflow. `main` contiene las versiones publicadas con su etiqueta, `develop` integra los cambios y cada uno se desarrolla en una rama `feature/`. Los mensajes de commit ocupan una línea con el formato `tipo: descripción`. La validación se activa una vez por copia del repositorio.

```bash
```

## 8. Solución de problemas

| Síntoma | Causa | Corrección |
|---|---|---|
| Keycloak no arranca y registra `invalidPassword` | `KC_ADMIN_PASSWORD` no cumple su política | Corregirla en `.env`. En un ambiente nuevo, ejecutar `docker compose down -v` y volver a arrancar |
| Keycloak rechaza la dirección de retorno | Se ingresó con `127.0.0.1` | Usar `http://localhost:3000` |
| La API responde 503 `IDENTITY_UNAVAILABLE` | Keycloak está detenido o el secreto no coincide | Revisar `docker compose ps` y `KC_API_CLIENT_SECRET` |
| La API responde 401 con una sesión recién iniciada | El emisor del token no coincide con `JWT_ISSUER_URI` | Igualar `JWT_ISSUER_URI` y `KC_HOSTNAME` |
| La aplicación responde 502 | El backend se recreó y Nginx conserva su dirección anterior | `docker compose restart frontend` |
| Todas las personas reciben 429 | Comparten IP detrás de otro proxy | Configurar en Nginx la IP real que envía ese proxy |
| El backend no arranca y menciona Flyway | Una migración falló o se modificó una ya aplicada | Revisar el registro, restaurar el archivo original y agregar el cambio en una migración nueva |
| SQL Server se detiene al iniciar | Memoria insuficiente | Asignar al menos 6 GB a Docker |
| La construcción falla al descargar | La red intercepta TLS o bloquea Maven Central o el registro de npm | Construir desde una red sin ese filtro |
| Un script SQL falla con los índices o muestra mal las tildes | Opciones de `sqlcmd` | Ejecutarlo con `-I` y `-f 65001` |
| El puerto está ocupado | Otro programa usa 3000, 8081 o 1433 | Liberarlo. El 3000 y el 8081 también están registrados en Keycloak y en la interfaz |
