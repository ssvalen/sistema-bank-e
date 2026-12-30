# Registro de decisiones

Decisiones que dieron forma al sistema de gestión de préstamos, versión 2.0.0. El contexto y las reglas de negocio están en el [análisis](01-analisis.md); la valoración técnica, en la [evaluación técnica](03-evaluacion-tecnica.md), y los diagramas, en [diagramas](diagramas/).

Cada decisión indica su contexto, las alternativas, lo decidido, sus consecuencias y dónde se comprueba. "No consta" significa que las fuentes del proyecto no registran las alternativas evaluadas. Si las fuentes no explican el motivo de una decisión, el contexto describe el problema que resuelve según el código. Los códigos RA remiten a los [riesgos aceptados](../seguridad/riesgos-aceptados.md) y los H, a los [hallazgos de seguridad](../seguridad/hallazgos.md).

## Índice

| Código | Decisión | Tema |
|---|---|---|
| [D-01](#d-01-monolito-modular) | Monolito modular | Arquitectura |
| [D-02](#d-02-cálculos-financieros-separados-de-la-infraestructura) | Cálculos financieros separados de la infraestructura | Arquitectura |
| [D-03](#d-03-contrato-de-la-api-definido-antes-de-programar) | Contrato de la API definido antes de programar | Arquitectura |
| [D-04](#d-04-sql-server-con-migraciones-versionadas) | SQL Server con migraciones versionadas | Datos |
| [D-05](#d-05-reglas-y-permisos-también-en-la-base) | Reglas y permisos también en la base | Datos |
| [D-06](#d-06-eliminación-física-o-lógica-según-los-préstamos) | Eliminación física o lógica según los préstamos | Datos |
| [D-07](#d-07-condiciones-del-modelo-copiadas-en-la-solicitud) | Condiciones del modelo copiadas en la solicitud | Datos |
| [D-08](#d-08-versiones-del-calendario-de-cuotas) | Versiones del calendario de cuotas | Datos |
| [D-09](#d-09-aritmética-decimal-exacta) | Aritmética decimal exacta | Dinero, redondeo y cobros |
| [D-10](#d-10-una-sola-fecha-de-negocio-la-de-guatemala) | Una sola fecha de negocio, la de Guatemala | Dinero, redondeo y cobros |
| [D-11](#d-11-pago-limitado-a-lo-vencido-y-la-cuota-en-curso) | Pago limitado a lo vencido y la cuota en curso | Dinero, redondeo y cobros |
| [D-12](#d-12-atraso-informativo-sin-cargos-por-mora) | Atraso informativo, sin cargos por mora | Dinero, redondeo y cobros |
| [D-13](#d-13-liquidación-sin-el-interés-de-cuotas-futuras) | Liquidación sin el interés de cuotas futuras | Dinero, redondeo y cobros |
| [D-14](#d-14-abono-que-mantiene-la-cuota-y-acorta-el-plazo) | Abono que mantiene la cuota y acorta el plazo | Dinero, redondeo y cobros |
| [D-15](#d-15-reverso-como-registro-que-compensa) | Reverso como registro que compensa | Dinero, redondeo y cobros |
| [D-16](#d-16-bloqueo-del-registro-y-control-de-versión) | Bloqueo del registro y control de versión | Concurrencia e idempotencia |
| [D-17](#d-17-clave-única-por-cobro-o-reverso) | Clave única por cobro o reverso | Concurrencia e idempotencia |
| [D-18](#d-18-reintento-automático-ante-interbloqueos) | Reintento automático ante interbloqueos | Concurrencia e idempotencia |
| [D-19](#d-19-cobro-sin-respuesta-conservado-en-el-navegador) | Cobro sin respuesta conservado en el navegador | Concurrencia e idempotencia |
| [D-20](#d-20-keycloak-como-servicio-de-identidad) | Keycloak como servicio de identidad | Identidad y permisos |
| [D-21](#d-21-permisos-por-rol-y-denegación-por-defecto) | Permisos por rol y denegación por defecto | Identidad y permisos |
| [D-22](#d-22-comprobación-de-la-sesión-en-cada-petición) | Comprobación de la sesión en cada petición | Identidad y permisos |
| [D-23](#d-23-sin-separación-obligatoria-de-funciones) | Sin separación obligatoria de funciones | Identidad y permisos |
| [D-24](#d-24-interfaz-azul-empresarial-y-con-barra-lateral) | Interfaz azul, empresarial y con barra lateral | Interfaz y correo |
| [D-25](#d-25-importes-calculados-solo-en-el-servidor) | Importes calculados solo en el servidor | Interfaz y correo |
| [D-26](#d-26-pnpm-como-único-gestor-de-node) | pnpm como único gestor de Node | Interfaz y correo |
| [D-27](#d-27-correos-solo-con-caracteres-ascii) | Correos solo con caracteres ASCII | Interfaz y correo |
| [D-28](#d-28-buzón-con-un-responsable-por-solicitud) | Buzón con un responsable por solicitud | Solicitudes y portal público |
| [D-29](#d-29-portal-sin-cuenta-y-con-verificación-manual) | Portal sin cuenta y con verificación manual | Solicitudes y portal público |
| [D-30](#d-30-código-de-seguimiento-secreto) | Código de seguimiento secreto | Solicitudes y portal público |
| [D-31](#d-31-límites-de-envío-y-tope-de-solicitudes) | Límites de envío y tope de solicitudes | Solicitudes y portal público |
| [D-32](#d-32-retirada-del-aviso-de-privacidad) | Retirada del aviso de privacidad | Solicitudes y portal público |
| [D-33](#d-33-docker-compose-con-servicios-aislados) | Docker Compose con servicios aislados | Despliegue |
| [D-34](#d-34-versiones-e-imágenes-fijas) | Versiones e imágenes fijas | Despliegue |
| [D-35](#d-35-entrega-en-dos-fases) | Entrega en dos fases | Alcance |
| [D-36](#d-36-cierre-del-alcance-sin-pantalla-de-inicio) | Cierre del alcance sin pantalla de inicio | Alcance |
| [D-37](#d-37-un-solo-entregable-sin-revisiones-periódicas) | Un solo entregable, sin revisiones periódicas | Alcance |

## Arquitectura

### D-01 Monolito modular

- **Contexto:** Una sola computadora local debe poder ejecutar todo el sistema y las operaciones de negocio cruzan clientes, solicitudes, préstamos y pagos.
- **Alternativas:** La especificación excluye los microservicios. No consta una comparación detallada.
- **Decisión:** Una sola aplicación de servidor, dividida en los módulos `clients`, `applications`, `loans`, `payments` y `security`, además de piezas comunes en `shared`. Los módulos se comunican mediante servicios e interfaces, no mediante los repositorios de otro.
- **Consecuencias:** Aprobar una solicitud y abrir su préstamo es una sola transacción, sin coordinación entre sistemas. A cambio, los módulos se despliegan juntos y hay dependencias en ambos sentidos entre `clients`, `applications` y `loans`. El buzón es una excepción: consulta datos de varios módulos para paginar y ordenar en la base.
- **Dónde:** [especificación](../ESPECIFICACION.md), sección 2, [contratos](../CONTRATOS.md), sección 5 y [`InboxReader`](../../backend/src/main/java/com/prestamos/applications/persistence/InboxReader.java).

### D-02 Cálculos financieros separados de la infraestructura

- **Contexto:** Un error de cálculo afecta al dinero del cliente. Las reglas deben poder probarse con muchos casos y sin base de datos.
- **Alternativas:** No consta.
- **Decisión:** La amortización, el reparto de pagos, los saldos, la liquidación y los abonos son clases Java sin dependencias de Spring ni de JPA, la tecnología de acceso a datos.
- **Consecuencias:** Las pruebas recorren muchos montos, plazos y tasas con rapidez. La especificación pide no crear abstracciones con una sola implementación; aun así, los contratos definen tres interfaces para estos cálculos, cada una con una implementación.
- **Dónde:** [`loans/domain`](../../backend/src/main/java/com/prestamos/loans/domain) y [`payments/domain`](../../backend/src/main/java/com/prestamos/payments/domain).

### D-03 Contrato de la API definido antes de programar

- **Contexto:** La interfaz y el servidor se construyen por separado y deben coincidir en rutas, datos y errores.
- **Alternativas:** No consta.
- **Decisión:** El archivo `openapi.yaml` es la referencia. Los errores usan un formato único, `ProblemDetail`, con un código estable y un mensaje en español.
- **Consecuencias:** La interfaz reacciona al código del error y no a su texto. Una prueba compara las rutas reales con el contrato. Los rechazos por exceso de peticiones o de tamaño los genera Nginx, el servidor web, sin ese formato.
- **Dónde:** [`openapi.yaml`](../openapi.yaml), [`ErrorCode`](../../backend/src/main/java/com/prestamos/shared/error/ErrorCode.java) y [`RouteInventoryIT`](../../backend/src/test/java/com/prestamos/securitytests/RouteInventoryIT.java).

## Datos

### D-04 SQL Server con migraciones versionadas

- **Contexto:** El enunciado exige T-SQL, el lenguaje de SQL Server, y un script de base de datos.
- **Alternativas:** No consta.
- **Decisión:** Flyway aplica los scripts numerados del esquema. Hibernate, que comunica Java con la base, solo comprueba que las tablas coincidan y nunca las modifica. Los datos de demostración tienen un historial aparte.
- **Consecuencias:** Cada cambio del esquema queda en el repositorio y se puede repetir. Una migración ya aplicada no se edita: se añade otra.
- **Dónde:** [scripts de migración](../../backend/src/main/resources/db/migration) y [`application.yml`](../../backend/src/main/resources/application.yml).

### D-05 Reglas y permisos también en la base

- **Contexto:** La revisión de seguridad observó que el usuario de la aplicación podía cambiar pagos, tasas y el historial de migraciones (H-14).
- **Alternativas:** Se partió del permiso general de escritura `db_datawriter` y se sustituyó por permisos por tabla.
- **Decisión:** La base repite las reglas esenciales con restricciones. La aplicación usa un usuario que puede insertar pagos, pero no modificarlos ni borrarlos. Otro usuario aplica las migraciones y ninguno es el administrador `sa`.
- **Consecuencias:** Un defecto de la aplicación no puede reescribir un pago. Cada tabla nueva necesita conceder sus permisos en la migración. El usuario de la aplicación todavía puede insertar pagos y cambiar préstamos y cuotas.
- **Dónde:** [`V1`](../../backend/src/main/resources/db/migration/V1__esquema.sql), [`V3`](../../backend/src/main/resources/db/migration/V3__permisos.sql) y [hallazgos](../seguridad/hallazgos.md).

### D-06 Eliminación física o lógica según los préstamos

- **Contexto:** El enunciado pide eliminar al cliente con sus solicitudes, pero borrar préstamos destruiría el historial financiero.
- **Alternativas:** No consta.
- **Decisión:** Se borra todo si no hay préstamos, se oculta al cliente si todos están pagados y se rechaza si hay saldo. El borrado se escribe de forma explícita, sin cascadas automáticas.
- **Consecuencias:** El historial de cobros se conserva. El documento de un cliente dado de baja se puede volver a registrar. Las operaciones sobre un cliente oculto responden que no existe.
- **Dónde:** [`ClientService`](../../backend/src/main/java/com/prestamos/clients/application/ClientService.java) y [especificación](../ESPECIFICACION.md), sección 3.2.

### D-07 Condiciones del modelo copiadas en la solicitud

- **Contexto:** Desde la fase 2, el supervisor puede cambiar la tasa y los límites de un modelo mientras hay solicitudes en proceso.
- **Alternativas:** No consta.
- **Decisión:** La solicitud guarda la tasa, el monto mínimo y los plazos con los que se registró. Los modelos se desactivan, no se borran.
- **Consecuencias:** Un cambio del modelo no altera lo que se ofreció al solicitante. El monto máximo no se copia, porque lo aprobado no puede superar lo solicitado. Los valores anteriores de un modelo solo quedan en los registros de la aplicación.
- **Dónde:** [`V4`](../../backend/src/main/resources/db/migration/V4__buzon_y_catalogo.sql), [`LoanApplication`](../../backend/src/main/java/com/prestamos/applications/domain/LoanApplication.java) y [reglas de la fase 2](../FASE2.md).

### D-08 Versiones del calendario de cuotas

- **Contexto:** Un abono a capital cambia las cuotas futuras y debe poder revertirse.
- **Alternativas:** No consta.
- **Decisión:** Las cuotas sustituidas no se borran ni se editan: se cierran. Las nuevas pertenecen a una versión posterior y revertir el abono crea otra versión con las cuotas anteriores.
- **Consecuencias:** Se conserva qué calendario estuvo vigente en cada momento. Todos los saldos deben leer solo las cuotas vigentes, y el sistema comprueba que su capital más lo abonado sume el capital aprobado.
- **Dónde:** [`V7`](../../backend/src/main/resources/db/migration/V7__abonos_a_capital.sql), [`Loan`](../../backend/src/main/java/com/prestamos/loans/persistence/Loan.java) y [`PrincipalBreakdown`](../../backend/src/main/java/com/prestamos/loans/domain/PrincipalBreakdown.java).

## Dinero, redondeo y cobros

### D-09 Aritmética decimal exacta

- **Contexto:** Los números de coma flotante no representan los centavos con exactitud y el redondeo deja diferencias entre cuotas.
- **Alternativas:** No consta.
- **Decisión:** Los importes son `BigDecimal` en Java y `DECIMAL(19,2)` en la base. La cuota y el interés mensual se redondean a dos decimales, con el medio centavo hacia arriba (`HALF_UP`). La última cuota absorbe la diferencia.
- **Consecuencias:** El capital termina siempre en cero. La última cuota puede variar en centavos: en el caso de referencia es de Q888.47 y las demás, de Q888.49.
- **Dónde:** [`FrenchAmortizationCalculator`](../../backend/src/main/java/com/prestamos/loans/domain/FrenchAmortizationCalculator.java) y [`MonthlyInterest`](../../backend/src/main/java/com/prestamos/loans/domain/MonthlyInterest.java).

### D-10 Una sola fecha de negocio, la de Guatemala

- **Contexto:** La fecha decide si una cuota está vencida, cuánto se puede cobrar y si una persona es mayor de edad.
- **Alternativas:** No consta.
- **Decisión:** Un reloj común en la zona `America/Guatemala` da la fecha de hoy. Los instantes se guardan en UTC, el horario universal. Cada vencimiento se cuenta desde la fecha de desembolso original.
- **Consecuencias:** El resultado no depende de la configuración del servidor ni del navegador. Las pruebas pueden fijar cualquier fecha.
- **Dónde:** [`ClockConfig`](../../backend/src/main/java/com/prestamos/shared/time/ClockConfig.java) y [contratos](../CONTRATOS.md), sección 4.

### D-11 Pago limitado a lo vencido y la cuota en curso

- **Contexto:** Un pago puede ser parcial, llegar con atraso o superar lo que corresponde cobrar.
- **Alternativas:** La especificación indica que un excedente nunca se convierte por sí solo en abono. No constan otras alternativas.
- **Decisión:** Se cubre primero la cuota más antigua y, en cada una, el interés antes que el capital. Lo que supera el máximo se rechaza.
- **Consecuencias:** El cliente no adelanta cuotas por error y la regla es fácil de explicar en caja. Pagar antes del vencimiento no reduce el interés. Quien quiera reducirlo usa un abono o la liquidación.
- **Dónde:** [`PaymentWindow`](../../backend/src/main/java/com/prestamos/loans/domain/PaymentWindow.java) y [`OldestFirstPaymentDistributor`](../../backend/src/main/java/com/prestamos/payments/domain/OldestFirstPaymentDistributor.java).

### D-12 Atraso informativo, sin cargos por mora

- **Contexto:** La especificación pide mostrar el estado de pago, y deja fuera la mora y las penalizaciones.
- **Alternativas:** No consta.
- **Decisión:** El atraso se calcula al consultar y no se guarda. No añade cargos ni intereses.
- **Consecuencias:** No hace falta un proceso diario que actualice préstamos. Si el banco cobra mora, tendrá que definir sus reglas y ampliar el sistema.
- **Dónde:** [`PaymentCondition`](../../backend/src/main/java/com/prestamos/loans/application/PaymentCondition.java) y [especificación](../ESPECIFICACION.md), secciones 1.2 y 5.2.

### D-13 Liquidación sin el interés de cuotas futuras

- **Contexto:** El cliente puede cancelar su deuda antes de tiempo y el importe cambia según el día.
- **Alternativas:** No consta.
- **Decisión:** Se cobra lo vencido, la cuota en curso con su interés y el capital posterior. El servidor calcula el importe y rechaza la operación si ya no coincide con el que confirmó el cajero.
- **Consecuencias:** El interés no cobrado queda anotado como condonado y no se confunde con lo pagado. El interés de la cuota en curso se cobra completo, aunque falten días para su vencimiento.
- **Dónde:** [`SettlementCalculator`](../../backend/src/main/java/com/prestamos/payments/domain/SettlementCalculator.java) y [`V5`](../../backend/src/main/resources/db/migration/V5__reverso_y_liquidacion.sql).

### D-14 Abono que mantiene la cuota y acorta el plazo

- **Contexto:** Un abono puede usarse para pagar menos cada mes o para terminar antes. El sistema debe aplicar una regla clara.
- **Alternativas:** No consta que se evaluara reducir la cuota y mantener el plazo. Como análisis posterior: esa opción alivia el pago mensual, mientras que la elegida reduce más el interés total.
- **Decisión:** Se conserva la cuota mensual y se recalculan las posteriores hasta agotar el nuevo saldo. Se exige la cuota en curso pagada y ningún atraso.
- **Consecuencias:** Con esa condición no hay que calcular interés por días. El cliente no puede elegir la otra modalidad.
- **Dónde:** [`PrepaymentCalculator`](../../backend/src/main/java/com/prestamos/payments/domain/PrepaymentCalculator.java) y [reglas de la fase 2](../FASE2.md), sección 8.

### D-15 Reverso como registro que compensa

- **Contexto:** En la fase 1, un error de caja no se podía corregir (RA-03).
- **Alternativas:** La especificación descarta editar o borrar pagos confirmados.
- **Decisión:** El supervisor revierte solo el último pago vigente, con un motivo. El pago original se conserva y se añade un registro del reverso.
- **Consecuencias:** Queda constancia completa del error y de su corrección. Para corregir un pago antiguo hay que revertir antes los posteriores, y un reverso no se puede deshacer.
- **Dónde:** [`ReversalRecorder`](../../backend/src/main/java/com/prestamos/payments/application/ReversalRecorder.java), [`V5`](../../backend/src/main/resources/db/migration/V5__reverso_y_liquidacion.sql) y [riesgos aceptados](../seguridad/riesgos-aceptados.md).

## Concurrencia e idempotencia

### D-16 Bloqueo del registro y control de versión

- **Contexto:** Dos personas pueden decidir la misma solicitud, cobrar el mismo préstamo o editar al mismo cliente a la vez.
- **Alternativas:** No consta.
- **Decisión:** Las operaciones críticas bloquean las filas en un orden fijo: el cliente antes que la solicitud o el préstamo. En la edición y las decisiones se compara además el número de versión que vio la persona.
- **Consecuencias:** Solo una de las dos operaciones prospera y la otra recibe un aviso claro. Quien llega segundo espera un momento. Toda operación nueva debe respetar el mismo orden.
- **Dónde:** [contratos](../CONTRATOS.md), sección 6, [`ApplicationService`](../../backend/src/main/java/com/prestamos/applications/application/ApplicationService.java) y [`LoanRepository`](../../backend/src/main/java/com/prestamos/loans/persistence/LoanRepository.java).

### D-17 Clave única por cobro o reverso

- **Contexto:** Si la respuesta se pierde, repetir el envío podría cobrar dos veces.
- **Alternativas:** Una tabla aparte de claves se consideró innecesaria en la especificación. En la fase 2, las restricciones únicas no bastaban, porque pagos y reversos están en tablas distintas.
- **Decisión:** Cada operación lleva una clave (`Idempotency-Key`) y una huella de sus datos. La clave se reserva al empezar con un bloqueo de SQL Server, `sp_getapplock`. Repetirla con los mismos datos devuelve el resultado original; con otros datos se rechaza.
- **Consecuencias:** Reintentar es seguro, incluso si el préstamo ya quedó pagado. La protección depende de conservar la clave y ata esta parte a SQL Server.
- **Dónde:** [`IdempotencyLock`](../../backend/src/main/java/com/prestamos/payments/persistence/IdempotencyLock.java), [`PaymentRecorder`](../../backend/src/main/java/com/prestamos/payments/application/PaymentRecorder.java) y [`RequestHash`](../../backend/src/main/java/com/prestamos/payments/application/RequestHash.java).

### D-18 Reintento automático ante interbloqueos

- **Contexto:** SQL Server cancela una de dos transacciones cuando cada una espera a la otra.
- **Alternativas:** Para el envío del portal se descartó el mecanismo común, porque cada reintento estrenaría un plazo y alargaría la espera del visitante.
- **Decisión:** La transacción completa se repite hasta cinco veces más. El portal tiene un reintento propio, con un límite total de 10 segundos.
- **Consecuencias:** Un conflicto aislado no llega a la persona. Si persiste, se le pide repetir la operación. El plazo del portal no incluye la espera por una conexión libre.
- **Dónde:** [`RetryOnDeadlock`](../../backend/src/main/java/com/prestamos/shared/persistence/RetryOnDeadlock.java) y [`SubmissionRecorder`](../../backend/src/main/java/com/prestamos/applications/application/SubmissionRecorder.java).

### D-19 Cobro sin respuesta conservado en el navegador

- **Contexto:** Al recargar la página se perdía la clave de un cobro cuyo resultado se desconocía (RA-08). La persona responsable no aceptó ese riesgo y pidió mitigarlo.
- **Alternativas:** Aceptar el riesgo, opción que se descartó.
- **Decisión:** La pestaña guarda la clave y lo mínimo para repetir la operación: tipo, préstamo, monto, recibo que se revierte, hora e identificador de la persona. No guarda tokens, datos del cliente ni el motivo del reverso. Además, se avisa de pagos recientes por el mismo monto.
- **Consecuencias:** Se puede reintentar tras recargar o volver a iniciar sesión. La protección se pierde al cerrar la pestaña; entonces hay que revisar el historial antes de cobrar.
- **Dónde:** [`attemptStore.ts`](../../frontend/src/payments/attemptStore.ts) y [riesgos aceptados](../seguridad/riesgos-aceptados.md).

## Identidad y permisos

### D-20 Keycloak como servicio de identidad

- **Contexto:** El sistema necesita cuentas del personal, contraseñas, roles y bloqueo por intentos fallidos.
- **Alternativas:** No consta.
- **Decisión:** Keycloak gestiona las cuentas mediante OpenID Connect, un estándar de inicio de sesión, con una base PostgreSQL propia. El navegador usa el flujo de código con PKCE, una protección contra el robo del código, y mantiene los tokens solo en memoria.
- **Consecuencias:** La aplicación no guarda contraseñas. Añade dos servicios al despliegue, y usuarios y roles se administran en otra consola. Durante el inicio de sesión se guarda un estado temporal en el navegador (RA-06), sin tokens.
- **Dónde:** [`loans-realm.json`](../../infra/keycloak/loans-realm.json), [`session.ts`](../../frontend/src/auth/session.ts) y [especificación](../ESPECIFICACION.md), sección 7.

### D-21 Permisos por rol y denegación por defecto

- **Contexto:** Una ruta olvidada o mal configurada expondría datos u operaciones.
- **Alternativas:** Los contratos descartan repartir los permisos en anotaciones de cada controlador.
- **Decisión:** Una única configuración enumera cada ruta y sus roles. Lo que no figura allí se deniega. Los campos desconocidos de una petición se rechazan.
- **Consecuencias:** Los permisos se revisan en un solo archivo y las pruebas recorren la matriz de roles. Ocultar opciones en pantalla es una comodidad, no el control.
- **Dónde:** [`SecurityConfig`](../../backend/src/main/java/com/prestamos/security/SecurityConfig.java) y [`RoleMatrixIT`](../../backend/src/test/java/com/prestamos/securitytests/RoleMatrixIT.java).

### D-22 Comprobación de la sesión en cada petición

- **Contexto:** Un token seguía sirviendo hasta cinco minutos después de cerrar la sesión o de deshabilitar al usuario (H-09).
- **Alternativas:** La revisión propuso aceptar ese plazo por escrito o reducirlo. La persona responsable no lo aceptó.
- **Decisión:** El servidor valida el token y pregunta a Keycloak, sin guardar la respuesta, si la sesión sigue activa y qué roles conserva.
- **Consecuencias:** El cierre de sesión y la retirada de un rol surten efecto en la siguiente petición. Cada petición añade una consulta y, si Keycloak no responde, el sistema interno deniega el acceso con un error 503.
- **Dónde:** [`SessionIntrospection`](../../backend/src/main/java/com/prestamos/security/SessionIntrospection.java) y [hallazgos](../seguridad/hallazgos.md).

### D-23 Sin separación obligatoria de funciones

- **Contexto:** La especificación debía definir si la misma persona puede registrar y aprobar una solicitud.
- **Alternativas:** La especificación indica que no se exige. No constan otras alternativas.
- **Decisión:** Quien registra una solicitud puede aprobarla si la tiene asignada. Siempre se guarda quién hizo cada paso.
- **Consecuencias:** Es un riesgo decidido, RA-01. La medida disponible es organizativa: no dar a una persona el rol de cajero junto con el de oficial o supervisor. Un sistema real debería impedirlo.
- **Dónde:** [especificación](../ESPECIFICACION.md), sección 7.1 y [riesgos aceptados](../seguridad/riesgos-aceptados.md).

## Interfaz y correo

### D-24 Interfaz azul, empresarial y con barra lateral

- **Contexto:** El enunciado pide un sistema amigable, y la fase 2 añadió secciones nuevas para las solicitudes y los modelos.
- **Alternativas:** No consta.
- **Decisión:** La persona responsable eligió un estilo empresarial en tonos azules con barra lateral, y aprobó el prototipo el 29/12/2026. Se construyó con React y los componentes de MUI, con todos los textos en español. El rojo se reserva para atrasos, errores y acciones que borran o rechazan.
- **Consecuencias:** Los colores están en un único tema y el inicio de sesión de Keycloak tiene uno propio a juego. MUI obliga a permitir estilos en línea en la política de seguridad del navegador (RA-05).
- **Dónde:** [`theme.ts`](../../frontend/src/theme.ts), [`SideMenu.tsx`](../../frontend/src/layout/SideMenu.tsx) y [reglas de la fase 2](../FASE2.md), sección 6.

### D-25 Importes calculados solo en el servidor

- **Contexto:** Repetir las fórmulas en la pantalla podría mostrar cifras distintas de las cobradas.
- **Alternativas:** No consta.
- **Decisión:** El servidor entrega la distribución prevista, los totales, los saldos y el importe pendiente de cada cuota. La pantalla los muestra antes de confirmar.
- **Consecuencias:** La vista previa y el cobro usan las mismas reglas. La vista previa requiere una consulta adicional al servidor.
- **Dónde:** [`PaymentPlanner`](../../backend/src/main/java/com/prestamos/payments/application/PaymentPlanner.java), [`ScheduleTotals`](../../backend/src/main/java/com/prestamos/loans/application/ScheduleTotals.java) y [reglas de la fase 2](../FASE2.md), sección 3.

### D-26 pnpm como único gestor de Node

- **Contexto:** La interfaz y las pruebas de navegador dependen de paquetes externos, y mezclar gestores produce instalaciones distintas.
- **Alternativas:** Las normas prohíben `npm`, `npx` y `yarn`. No consta la comparación que llevó a elegir pnpm.
- **Decisión:** Por decisión de la persona responsable, pnpm se usa en desarrollo, imágenes, integración continua y auditoría, con versión fija y archivo de bloqueo.
- **Consecuencias:** Las instalaciones se pueden repetir. Quien desarrolle necesita pnpm 11.3.0. La integración continua lo instala con un paso propio, porque la acción oficial usa `npm`.
- **Dónde:** [normas de desarrollo](../NORMAS_DESARROLLO.md), sección 5, [`package.json`](../../frontend/package.json) y [versiones](../VERSIONES.md).

### D-27 Correos solo con caracteres ASCII

- **Contexto:** Las direcciones con tildes, ñ u otros caracteres especiales no coinciden con el formato de correo del contrato de la API.
- **Alternativas:** No consta.
- **Decisión:** Por decisión de la persona responsable, solo se admiten caracteres ASCII, los básicos del teclado sin tildes ni ñ. La regla se aplica en la pantalla y en el servidor, para clientes y para el portal.
- **Consecuencias:** Una dirección internacional válida se rechaza con un mensaje junto al campo. La base no repite esta regla: un correo antiguo que no la cumpla se puede ver, pero habrá que corregirlo al editar al cliente.
- **Dónde:** [`AsciiEmail`](../../backend/src/main/java/com/prestamos/clients/api/AsciiEmail.java), [`clientFields.ts`](../../frontend/src/clients/clientFields.ts) y [contratos](../CONTRATOS.md), sección 9.

## Solicitudes y portal público

### D-28 Buzón con un responsable por solicitud

- **Contexto:** Varias personas atienden solicitudes y dos podrían trabajar en la misma.
- **Alternativas:** No consta.
- **Decisión:** La asignación es independiente de la situación de la solicitud. Cualquiera que pueda decidir toma una libre, solo el supervisor reasigna, y solo decide quien la tiene asignada. Se guarda el historial.
- **Consecuencias:** Siempre se sabe quién responde por cada caso. Solo se puede asignar a quien haya entrado al menos una vez, porque el sistema no consulta la lista de usuarios de Keycloak.
- **Dónde:** [`AssignmentService`](../../backend/src/main/java/com/prestamos/applications/application/AssignmentService.java) y [reglas de la fase 2](../FASE2.md), secciones 1 y 5.

### D-29 Portal sin cuenta y con verificación manual

- **Contexto:** Cualquiera puede escribir datos ajenos en un formulario público.
- **Alternativas:** El anexo de la especificación descarta crear al cliente antes de verificarlo y asociarlo por coincidencia de documento.
- **Decisión:** Los datos declarados se guardan aparte y no se corrigen. Una persona comprueba la identidad y vincula la solicitud a un cliente. Sin ese paso no se puede aprobar, regla que también impone la base.
- **Consecuencias:** El portal no altera a los clientes ni revela quién lo es. Exige trabajo manual y la vinculación es definitiva. Si los documentos no coinciden, se advierte y se registra, pero no se impide.
- **Dónde:** [`PortalService`](../../backend/src/main/java/com/prestamos/applications/application/PortalService.java), [`V6`](../../backend/src/main/resources/db/migration/V6__portal_publico.sql) y [reglas de la fase 2](../FASE2.md), sección 9.

### D-30 Código de seguimiento secreto

- **Contexto:** El solicitante no tiene cuenta, y un número de solicitud correlativo se podría adivinar.
- **Alternativas:** La especificación descarta usar el número de solicitud.
- **Decisión:** Se genera un código aleatorio de 26 caracteres, equivalente a 130 bits, y se muestra una sola vez. La base guarda solo su resumen SHA-256. El código nunca aparece en la dirección web ni en los registros.
- **Consecuencias:** Una copia de la base no permite usar los códigos. Un código perdido no se puede recuperar. Quien lo obtenga ve la situación general, sin nombres ni montos.
- **Dónde:** [`TrackingCode`](../../backend/src/main/java/com/prestamos/applications/domain/TrackingCode.java) y [`PublicStatus`](../../backend/src/main/java/com/prestamos/applications/domain/PublicStatus.java).

### D-31 Límites de envío y tope de solicitudes

- **Contexto:** Un formulario abierto puede recibir envíos automáticos.
- **Alternativas:** Una prueba contra automatización o la confirmación del correo se dejaron como condición previa para publicar en Internet.
- **Decisión:** Nginx limita las peticiones por dirección IP, con valores más estrictos para enviar y consultar. Un tope configurable, de 500 solicitudes sin verificar ni responsable, detiene los envíos nuevos.
- **Consecuencias:** El trabajo interno no se detiene. Un visitante malintencionado puede llenar el portal en unas horas; la persona responsable aceptó ese riesgo solo para el entorno local (RA-11 y RA-12).
- **Dónde:** [`nginx.conf`](../../frontend/nginx.conf), [`PortalSettings`](../../backend/src/main/java/com/prestamos/applications/application/PortalSettings.java) y [riesgos aceptados](../seguridad/riesgos-aceptados.md).

### D-32 Retirada del aviso de privacidad

- **Contexto:** El portal llegó a tener un aviso de privacidad con una casilla de aceptación.
- **Alternativas:** Mantener el aviso, que era el diseño anterior. No constan otras.
- **Decisión:** La persona responsable decidió retirar el aviso y su casilla el 30/12/2026.
- **Consecuencias:** El portal no informa del uso de los datos, de cuánto se conservan ni de cómo pedir su borrado. **Queda pendiente consultar con el área legal antes de usarlo con clientes reales.** Los datos de una solicitud rechazada sin verificar se borran a mano, con un procedimiento documentado.
- **Dónde:** [`V8`](../../backend/src/main/resources/db/migration/V8__sin_aviso_de_privacidad.sql), [procedimiento de borrado](../seguridad/borrado-solicitudes.md) y [hallazgos](../seguridad/hallazgos.md), H-24.

## Despliegue

### D-33 Docker Compose con servicios aislados

- **Contexto:** El enunciado pide Docker Compose y un arranque sencillo en un equipo local.
- **Alternativas:** El puerto del servidor de la aplicación se publicaba al principio. Se retiró porque permitía evitar los límites de Nginx (H-13).
- **Decisión:** Un comando inicia el servidor web, la aplicación, Keycloak y las dos bases. Los puertos solo se abren en el propio equipo y las redes separan los servicios que no deben comunicarse. La interfaz y la API comparten dirección.
- **Consecuencias:** No hace falta instalar Java ni Node, pero se necesitan 6 GB de memoria para Docker. La configuración usa HTTP y Keycloak en modo de desarrollo: **no es apta para producción**.
- **Dónde:** [`docker-compose.yml`](../../docker-compose.yml), [README](../../README.md) y [hallazgos](../seguridad/hallazgos.md).

### D-34 Versiones e imágenes fijas

- **Contexto:** Una etiqueta de imagen puede publicarse de nuevo con otro contenido (H-17).
- **Alternativas:** Se partió de imágenes fijadas solo por etiqueta.
- **Decisión:** Las dependencias tienen versión exacta y las imágenes, además, un resumen `sha256`.
- **Consecuencias:** La misma versión del proyecto usa siempre los mismos componentes. Las actualizaciones de seguridad no llegan solas: hay que renovarlas y probarlas.
- **Dónde:** [versiones](../VERSIONES.md) y [plazos para vulnerabilidades](../DEPENDENCIAS.md).

## Alcance

### D-35 Entrega en dos fases

- **Contexto:** El enunciado se podía cumplir sin las funciones más complejas, que además necesitaban reglas propias.
- **Alternativas:** El portal público se trasladó a la fase 2, según las decisiones acordadas en la especificación.
- **Decisión:** La fase 1 cubre el enunciado y los controles de seguridad. La fase 2 se condicionó a que la primera estuviera completa y probada, y a definir antes sus reglas.
- **Consecuencias:** Hubo una versión estable, `v1.0.0`, antes de ampliar. La fase 2 tuvo que migrar datos existentes, por ejemplo para copiar las condiciones de los modelos.
- **Dónde:** [especificación](../ESPECIFICACION.md), secciones 1.2 y 1.3 y anexo A y [reglas de la fase 2](../FASE2.md).

### D-36 Cierre del alcance sin pantalla de inicio

- **Contexto:** El diseño contemplaba una pantalla de inicio con un resumen por rol.
- **Alternativas:** Incluir esa pantalla, opción que se descartó.
- **Decisión:** La persona responsable cerró el alcance el 30/12/2026 sin ella.
- **Consecuencias:** La aplicación abre directamente en la lista de clientes. La barra lateral muestra cuántas solicitudes esperan atención. Cualquier función nueva exige otra aprobación.
- **Dónde:** [`routes.ts`](../../frontend/src/routes.ts) y [reglas de la fase 2](../FASE2.md), sección 6.

### D-37 Un solo entregable, sin revisiones periódicas

- **Contexto:** La revisión de seguridad dejó riesgos aceptados y dependencias que envejecen.
- **Alternativas:** Fijar una revisión trimestral de riesgos, opción que se descartó.
- **Decisión:** La persona responsable decidió no programarla, porque se trata de una entrega única.
- **Consecuencias:** Siguen vigentes los plazos para corregir dependencias vulnerables. Si el sistema pasa a uso real, conviene asignar un responsable y volver a valorar los riesgos aceptados solo para el entorno local.
- **Dónde:** [riesgos aceptados](../seguridad/riesgos-aceptados.md) y [plazos para vulnerabilidades](../DEPENDENCIAS.md).
