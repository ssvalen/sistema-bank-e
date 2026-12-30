# Gestión de préstamos

Aplicación web para gestionar clientes, solicitudes, préstamos y pagos en efectivo de una entidad financiera. Incluye un portal público donde cualquier persona puede solicitar un préstamo sin crear una cuenta.

La interfaz está hecha con React, TypeScript y MUI. La API usa Java 17 y Spring Boot, los datos se guardan en SQL Server y Keycloak administra los usuarios y las sesiones.

## Requisitos

Se necesita Docker con Compose 2.17 o posterior, 6 GB de memoria asignada y los puertos 3000, 8081 y 1433 libres. En Windows, los comandos se ejecutan desde Git Bash.

## Ejecución

```bash
git clone https://github.com/ssvalen/sistema-bank-e.git
cd sistema-bank-e
bash .github/scripts/create-env.sh
docker compose up --build
```

El tercer comando crea el archivo `.env` con contraseñas aleatorias. También se puede copiar `.env.example` y completarlo a mano. El primer arranque tarda varios minutos.

| Servicio | Dirección |
|---|---|
| Aplicación del personal | http://localhost:3000 |
| Solicitud de préstamo en el portal | http://localhost:3000/solicitar |
| Consulta de una solicitud en el portal | http://localhost:3000/seguimiento |
| Consola de Keycloak | http://localhost:8081/admin |
| Swagger de la API, opcional | http://localhost:8082 |
| SQL Server, base `loans` | `localhost,1433` |

Se debe ingresar con `localhost`, porque Keycloak rechaza `127.0.0.1`. El Swagger se inicia con `docker compose --profile docs up -d swagger`.

## Usuarios de demostración

Las contraseñas están en las variables `DEMO_*_PASSWORD` del archivo `.env`.

| Usuario | Puesto | Funciones |
|---|---|---|
| `officer` | Oficial de créditos | Registra clientes y atiende solicitudes |
| `cashier` | Cajero | Registra pagos, abonos a capital y liquidaciones |
| `supervisor` | Supervisor | Realiza las funciones del oficial, elimina clientes, reasigna solicitudes, administra los modelos de préstamo y revierte pagos |

La base incluye cinco clientes ficticios con préstamos y solicitudes en distintos estados.

## Detener la aplicación

```bash
docker compose down       # conserva los datos
docker compose down -v    # borra las bases de datos y los usuarios
```

## Desarrollo local

Se necesita JDK 17, Node 24.15 o 26, pnpm 11.3.0 y el puerto 8080 libre. Primero se inician las bases de datos y Keycloak.

```bash
docker compose up -d db db-init keycloak
```

El backend se ejecuta desde la raíz con estas variables.

```bash
set -a; . ./.env; set +a
export DB_URL='jdbc:sqlserver://localhost:1433;databaseName=loans;encrypt=true;trustServerCertificate=true'
export JWT_ISSUER_URI=http://localhost:8081/realms/loans
export JWT_JWK_SET_URI=http://localhost:8081/realms/loans/protocol/openid-connect/certs
export JWT_INTROSPECTION_URI=http://localhost:8081/realms/loans/protocol/openid-connect/token/introspect
export JWT_AUDIENCE=loans-api DEMO_DATA=true
cd backend && ./mvnw spring-boot:run
```

El frontend se ejecuta en otra terminal y queda disponible en http://localhost:3000.

```bash
cd frontend && pnpm install --frozen-lockfile && pnpm dev
```

## Documentación

| Documento | Contenido |
|---|---|
| [Documentación del proyecto](docs/proyecto/documentacion-del-proyecto.md) | Análisis, arquitectura, tecnologías y decisiones de diseño |
| [Manual técnico](docs/proyecto/manual-tecnico.md) | Configuración, API, copias de seguridad y mantenimiento |
| [Manual de usuario](docs/proyecto/manual-de-usuario.md) | Uso de la aplicación por puesto y del portal |
| [Diagramas](docs/proyecto/diagramas) | Arquitectura, entidad relación y registro de operaciones |
| [Contrato de la API](docs/openapi.yaml) | Definición de los endpoints en OpenAPI |
| [Scripts de la base de datos](backend/src/main/resources/db/migration) | Tablas, permisos y datos iniciales en T-SQL |
