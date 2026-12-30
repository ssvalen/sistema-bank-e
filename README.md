# Gestión de préstamos

Aplicación web para que el personal de un banco gestione clientes, solicitudes, préstamos y pagos en efectivo. Incluye un portal público para pedir un préstamo en línea sin cuenta. React y Nginx, Spring Boot, SQL Server y Keycloak.

## Requisitos

- Docker con Compose 2.17 o posterior. No hace falta instalar Java ni Node.
- 6 GB de memoria para Docker. SQL Server exige al menos 2 GB.
- En equipos ARM, SQL Server no tiene imagen propia y se ejecuta emulado (en macOS, con Rosetta activado en Docker Desktop). Es más lento y no se ha probado.
- Puertos libres: 3000, 8081 y 1433.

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
| `DEMO_*_PASSWORD` | Igual que `KC_ADMIN_PASSWORD` |
| `KC_API_CLIENT_SECRET` | 32 caracteres aleatorios o más. Con él, el backend consulta en Keycloak si la sesión sigue activa |
| `KC_ADMIN_PASSWORD` | 12 caracteres o más, distinta del usuario y fuera de la lista de contraseñas comunes |
| `KC_DB_PASSWORD`, `KC_ADMIN_USERNAME` | Sin regla propia; no las deje vacías |
| `PORTAL_*` | Opcionales: nombre de la entidad, teléfono, correo y máximo de solicitudes del portal sin atender (500) |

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
| Aplicación del personal | http://localhost:3000 |
| Portal: solicitar un préstamo | http://localhost:3000/solicitar |
| Portal: consultar una solicitud | http://localhost:3000/seguimiento |
| Consola de Keycloak | http://localhost:8081/admin |
| API, a través de Nginx | http://localhost:3000/api/v1 |
| Swagger de la API, opcional. Se inicia con `docker compose --profile docs up -d swagger` | http://localhost:8082 |
| SQL Server | `localhost,1433`, base `loans` |

Los puertos solo se abren en el propio equipo.

### Usuarios de demostración

Las contraseñas son las de `.env`.

| Usuario | Rol | Puede |
|---|---|---|
| `officer` | Oficial de créditos | Crear y editar clientes; registrar, tomar, verificar y decidir solicitudes |
| `cashier` | Cajero | Ver clientes y préstamos; registrar pagos, abonos a capital y liquidaciones |
| `supervisor` | Supervisor | Lo mismo que el oficial; además, eliminar clientes, reasignar solicitudes, gestionar modelos de préstamo y revertir pagos |

Los usuarios y roles se administran en la consola de Keycloak, realm `loans`, con `KC_ADMIN_USERNAME` y `KC_ADMIN_PASSWORD`. Los roles son del cliente `loans-api`. Tras cinco contraseñas erróneas seguidas la cuenta se bloquea un minuto, también la de administración, y el tiempo aumenta si los fallos continúan.

Las contraseñas de demostración son permanentes. Para una cuenta real:

1. En **Users**, cree el usuario con su correo, nombre y apellido.
2. En **Credentials**, asigne una contraseña con **Temporary** activado y entréguela por un medio seguro.
3. En **Role mapping**, asigne su rol de `loans-api`.

Keycloak pide una contraseña nueva en el primer ingreso, distinta de la temporal, que deja de servir. Después, cada persona puede cambiar la suya desde el menú de usuario de la aplicación; Keycloak pide antes la actual. En http://localhost:8081/realms/loans/account puede ver y cerrar sus sesiones.

Hay cinco clientes ficticios: con préstamo al día, en atraso, pagado, con solicitud en proceso y con solicitud rechazada.

### Detener y reiniciar los datos

```bash
docker compose down       # conserva los datos
docker compose down -v    # borra las bases de datos y los usuarios
```

Las contraseñas de `.env` y los cambios en `infra/keycloak` se aplican al crear los datos. Para cambiarlos después, reinicie los datos. También hay que hacerlo si los datos se crearon antes de existir `KC_API_CLIENT_SECRET`: sin ese cambio, la aplicación responde con error 503.

Los entornos creados antes del tema de inicio de sesión siguen con el de Keycloak. Para activarlo sin perder datos, ejecute `docker compose up -d keycloak` y, en la consola, realm `loans`, elija `prestamos` en **Realm settings**, **Themes**, **Login theme**.

## Desarrollo local

Necesita JDK 17, Node 24.15 o 26, pnpm 11.3.0 y el puerto 8080 libre. Con Docker Compose, el backend no publica ese puerto. Este proyecto no usa `npm`, `npx` ni `yarn`.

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
- **Los pagos no se editan.** Un error de caja lo corrige el supervisor con un reverso, empezando siempre por el último pago.
- **El portal no muestra un aviso de privacidad.** Antes de abrirlo a clientes reales, consulte con el área legal qué debe informar sobre los datos que pide.
- **El código de seguimiento no se puede recuperar.** Si alguien lo pierde, el personal puede buscar su solicitud en el buzón mientras siga en proceso.
- **Los datos de una solicitud del portal rechazada no se borran solos.** Se borran a mano con [este procedimiento](docs/seguridad/borrado-solicitudes.md).
- **Un pago sin respuesta** se puede reintentar sin cobrarlo dos veces, también después de recargar la página o de volver a iniciar sesión. Esa protección se pierde al cerrar la pestaña, al descartar el intento o si el navegador bloquea el almacenamiento: en esos casos, revise el historial de pagos antes de cobrar de nuevo.
- **El portal público limita las peticiones por IP:** unas 10 solicitudes seguidas y después 3 por minuto; unas 20 consultas de código y después 10 por minuto. Al superarlo responde 429. Detrás de otro proxy, o si Docker oculta la IP de origen, todas las personas comparten el mismo límite.
- Si Keycloak no arranca y su registro muestra `invalidPassword`, `KC_ADMIN_PASSWORD` no cumple su regla. Corríjala en `.env` y ejecute `docker compose down -v` antes de volver a arrancar.
- Si recrea solo el backend y la aplicación responde con error 502, ejecute `docker compose restart frontend`.
- Las redes que interceptan TLS o bloquean Maven Central y el registro de npm impiden construir las imágenes. Construya en una red sin ese filtro.
- Para ejecutar a mano los scripts de `backend/src/main/resources/db/migration`, use `sqlcmd` con `-I`, que exige el índice filtrado, y `-f 65001` para las tildes.
- No hay alertas automáticas de seguridad; los eventos solo quedan en los registros.

## Documentación

- [Documentación del proyecto](docs/proyecto): documento general, manual técnico, manual de usuario y diagramas
- [Especificación](docs/ESPECIFICACION.md), [contrato de la API](docs/openapi.yaml) y [contratos internos](docs/CONTRATOS.md)
- [Diagrama entidad/relación](docs/diagrama-er.md) y [scripts T-SQL](backend/src/main/resources/db/migration)
- [Controles de seguridad](docs/SEGURIDAD_OWASP.md), [versiones](docs/VERSIONES.md) y [normas de desarrollo](docs/NORMAS_DESARROLLO.md)
- [Reglas de la fase 2](docs/FASE2.md): buzón, modelos, portal, abonos, reverso y liquidación
- [Estado de la entrega](docs/entrega.md)
