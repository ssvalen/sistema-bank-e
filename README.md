# Gestión de préstamos

Aplicación web para que el personal de un banco gestione clientes, solicitudes, préstamos y pagos en efectivo. React y Nginx, Spring Boot, SQL Server y Keycloak.

## Requisitos

- Docker con Compose 2.17 o posterior. No hace falta instalar Java ni Node.
- 6 GB de memoria para Docker. SQL Server exige al menos 2 GB.
- En equipos ARM, SQL Server no tiene imagen propia y se ejecuta emulado (en macOS, con Rosetta activado en Docker Desktop). Es más lento y no se ha probado.
- Puertos libres: 3000, 8080, 8081 y 1433.

## Ejecución

```bash
git clone https://github.com/ssvalen/sistema-bank-e.git
cd sistema-bank-e
cp .env.example .env
```

Complete `.env`. Use solo letras, números, punto, guion y guion bajo.

| Variables | Regla |
|---|---|
| `MSSQL_SA_PASSWORD`, `DB_MIGRATOR_PASSWORD`, `DB_APP_PASSWORD` | 8 caracteres o más, de tres tipos: mayúsculas, minúsculas, números o símbolos |
| `DEMO_*_PASSWORD` | 12 caracteres o más, distintas del usuario |
| `KC_API_CLIENT_SECRET` | 32 caracteres aleatorios o más. Con él, el backend consulta en Keycloak si la sesión sigue activa |
| `KC_DB_PASSWORD`, `KC_ADMIN_USERNAME`, `KC_ADMIN_PASSWORD` | Sin regla propia; no las deje vacías |

En lugar de copiar y completar el archivo, este comando lo crea con contraseñas aleatorias (en Windows, desde Git Bash):

```bash
bash .github/scripts/create-env.sh
```

Después:

```bash
docker compose up --build
```

El primer arranque tarda varios minutos. Abra **http://localhost:3000**. No use `127.0.0.1`: Keycloak solo admite la dirección con `localhost`.

| Servicio | Dirección |
|---|---|
| Aplicación | http://localhost:3000 |
| Consola de Keycloak | http://localhost:8081/admin |
| API | http://localhost:8080/api/v1 |
| SQL Server | `localhost,1433`, base `loans` |

Los puertos solo se abren en el propio equipo.

### Usuarios de demostración

Las contraseñas son las de `.env`.

| Usuario | Rol | Puede |
|---|---|---|
| `officer` | Oficial de créditos | Crear y editar clientes, registrar y decidir solicitudes |
| `cashier` | Cajero | Ver clientes y préstamos, registrar pagos |
| `supervisor` | Supervisor | Lo mismo que el oficial y eliminar clientes |

Los usuarios y roles se administran en la consola de Keycloak, realm `loans`, con `KC_ADMIN_USERNAME` y `KC_ADMIN_PASSWORD`. Los roles son del cliente `loans-api`.

Hay cinco clientes ficticios: con préstamo al día, en atraso, pagado, con solicitud en proceso y con solicitud rechazada.

### Detener y reiniciar los datos

```bash
docker compose down       # conserva los datos
docker compose down -v    # borra las bases de datos y los usuarios
```

Las contraseñas de `.env` y los cambios en `infra/keycloak/loans-realm.json` se aplican al crear los datos. Para cambiarlos después, reinicie los datos. También hay que hacerlo si los datos se crearon antes de existir `KC_API_CLIENT_SECRET`: sin ese cambio, la aplicación responde con error 503.

## Desarrollo local

Necesita JDK 17, Node 24.15 o 26 y pnpm 11.3.0. Este proyecto no usa `npm`, `npx` ni `yarn`.

```bash
docker compose up -d db db-init keycloak
```

Backend, desde la raíz:

```bash
set -a; . ./.env; set +a
export DB_URL='jdbc:sqlserver://localhost:1433;databaseName=loans;encrypt=true;trustServerCertificate=true'
export JWT_ISSUER_URI=http://localhost:8081/realms/loans
export JWT_JWK_SET_URI=http://localhost:8081/realms/loans/protocol/openid-connect/certs
export JWT_INTROSPECTION_URI=http://localhost:8081/realms/loans/protocol/openid-connect/token/introspect
export JWT_AUDIENCE=loans-api DEMO_DATA=true
cd backend && ./mvnw spring-boot:run
```

Frontend, en http://localhost:3000:

```bash
cd frontend && pnpm install --frozen-lockfile && pnpm dev
```

## Pruebas

| Pruebas | Comando | Necesita |
|---|---|---|
| Backend, unitarias | `cd backend && ./mvnw test` | JDK 17 |
| Backend, todas | `cd backend && ./mvnw verify` | JDK 17 y Docker |
| Frontend | `cd frontend && pnpm test && pnpm lint && pnpm build` | Node y pnpm |
| Recorrido completo | `cd e2e && pnpm install --frozen-lockfile && pnpm test` | Aplicación en marcha con Docker Compose y Google Chrome |

El recorrido completo lee las contraseñas de `.env` y crea clientes ficticios, por lo que se puede repetir. Para probar la baja de un cliente, atrasa en la base las fechas de un préstamo propio.

La integración continua repite estas pruebas, construye las imágenes y revisa dependencias, secretos e historia. El secreto `NVD_API_KEY` del repositorio es opcional. Sin él, la primera descarga de vulnerabilidades de [NVD](https://nvd.nist.gov/developers/request-an-api-key) tarda cerca de una hora y puede fallar por límite de peticiones.

## Ramas

Gitflow: `main` es la versión estable, `develop` integra y cada cambio va en una rama `feature/` creada desde `develop`. Todo entra por pull request.

## Problemas conocidos

- **Solo para uso local.** Usa HTTP, Keycloak en modo `start-dev` y `trustServerCertificate=true` hacia SQL Server. Fuera de un equipo local hacen falta HTTPS y certificados válidos.
- **Un error de caja no se puede corregir** desde la aplicación: los pagos no se editan ni se anulan.
- **Un pago sin respuesta** se puede reintentar sin cobrarlo dos veces, también después de recargar la página o de volver a iniciar sesión. Esa protección se pierde al cerrar la pestaña, al descartar el intento o si el navegador bloquea el almacenamiento: en esos casos, revise el historial de pagos antes de cobrar de nuevo.
- Si recrea solo el backend y la aplicación responde con error 502, ejecute `docker compose restart frontend`.
- Las redes que interceptan TLS o bloquean Maven Central y el registro de npm impiden construir las imágenes. Construya en una red sin ese filtro.
- Para ejecutar a mano los scripts de `backend/src/main/resources/db/migration`, use `sqlcmd` con `-I`, que exige el índice filtrado, y `-f 65001` para las tildes.
- No hay alertas automáticas de seguridad; los eventos solo quedan en los registros.

## Documentación

- [Especificación](docs/ESPECIFICACION.md), [contrato de la API](docs/openapi.yaml) y [contratos internos](docs/CONTRATOS.md)
- [Diagrama entidad/relación](docs/diagrama-er.md) y [scripts T-SQL](backend/src/main/resources/db/migration)
- [Controles de seguridad](docs/SEGURIDAD_OWASP.md), [versiones](docs/VERSIONES.md) y [normas de desarrollo](docs/NORMAS_DESARROLLO.md)
- [Estado de la entrega](docs/entrega.md)
