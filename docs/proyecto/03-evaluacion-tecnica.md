# Evaluación técnica

Este documento recoge los puntos técnicos que se evaluaron en el sistema de gestión de préstamos, versión 2.0.0, qué se encontró y cómo se resolvió cada uno. Abarca las dos fases: la 1 (clientes, solicitudes, préstamos y pagos) y la 2 (buzón, modelos de préstamo, reversos, liquidación, abonos a capital y portal público). El contexto está en el [análisis](01-analisis.md) y las razones de diseño, en las [decisiones](02-decisiones.md).

## Conclusión

- **El sistema funciona completo en un equipo local.** En esta versión pasaron 1,774 pruebas unitarias del servidor, 1,878 de integración con SQL Server, 292 de interfaz y 26 recorridos en Google Chrome con todos los servicios reales.
- **No se encontraron defectos críticos ni altos en la revisión de seguridad.** Los dos de severidad media se corrigieron. Los riesgos que siguen abiertos se indican en cada sección.
- **No está listo para clientes reales.** Antes hacen falta HTTPS, un control contra envíos automáticos en el portal y una consulta con el área legal sobre lo que el portal debe informar de los datos que pide.
- **Hay comprobaciones sin hacer**, reunidas en la sección [Lo que falta comprobar](#lo-que-falta-comprobar).

## Resumen

Estados: **Resuelto**, sin límites conocidos de importancia; **Resuelto con límites**, funciona y la sección indica qué no cubre; **Aceptado en local**, válido solo en el equipo donde se instala; **Parcial**, queda algo por hacer o comprobar.

| N.º | Punto evaluado | Riesgo | Solución | Estado |
|---|---|---|---|---|
| 1 | [Exactitud del dinero](#1-exactitud-del-dinero-y-redondeo) | Centavos perdidos o inventados | Aritmética decimal y última cuota que absorbe el residuo | Resuelto |
| 2 | [Calendario y atraso](#2-calendario-y-atraso) | Vencimientos o atrasos en un día equivocado | Fecha de Guatemala y vencimientos desde la fecha original | Resuelto |
| 3 | [Liquidación, abonos y reversos](#3-liquidación-abonos-y-reversos) | Cobrar interés indebido o perder el historial | Importe calculado por el servidor, versiones del cronograma y registro compensatorio | Resuelto |
| 4 | [Operaciones simultáneas](#4-operaciones-simultáneas) | Dos aprobaciones o cobros de más | Bloqueos en un orden fijo, versión y reintento | Resuelto con límites |
| 5 | [Cobros repetidos](#5-cobros-repetidos-idempotencia) | Cobrar dos veces tras perder una respuesta | Clave única por operación | Resuelto con límites |
| 6 | [Transacciones](#6-transacciones) | Operaciones a medias | Una transacción por operación | Resuelto |
| 7 | [Modelo de datos](#7-modelo-de-datos-restricciones-e-índices) | Datos imposibles aunque falle la aplicación | Restricciones, índices y permisos por tabla | Resuelto con límites |
| 8 | [Migraciones](#8-migraciones-v1-a-v8) | Perder o alterar datos al actualizar | Flyway, de V1 a V8, probado con datos previos | Resuelto |
| 9 | [Autenticación](#9-autenticación-y-sesión) | Suplantación o acceso tras cerrar sesión | Keycloak y consulta de la sesión en cada petición | Resuelto con límites |
| 10 | [Autorización](#10-autorización-y-separación-de-funciones) | Operar sin permiso | Denegación por defecto y matriz de roles | Resuelto con límites |
| 11 | [Auditoría](#11-auditoría-y-registros) | No saber quién hizo qué, o filtrar datos | Autoría en la base y registros sin datos personales | Resuelto con límites |
| 12 | [Portal público](#12-portal-público) | Abuso, filtración o bloqueo del servicio | Límites, plazo, tope y verificación manual | Aceptado en local |
| 13 | [Datos de solicitudes del portal](#13-borrado-de-datos-del-portal) | Conservar datos sin forma de borrarlos | Procedimiento manual probado | Parcial |
| 14 | [Validación de entradas](#14-validación-de-entradas) | Inyección o cambio de campos reservados | Parámetros, campos cerrados y textos revisados | Resuelto |
| 15 | [Nginx y cabeceras](#15-nginx-cabeceras-y-política-de-contenido) | Código ajeno o exceso de peticiones | Política de contenido y límites por IP | Parcial |
| 16 | [Secretos y dependencias](#16-secretos-y-dependencias) | Credenciales expuestas o componentes vulnerables | Variables de entorno, versiones fijas y análisis | Parcial |
| 17 | [OWASP ASVS](#17-revisión-según-owasp-asvs) | Controles básicos omitidos | Lista de 70 requisitos con evidencia | Parcial |
| 18 | [Correo y tareas programadas](#18-correo-y-tareas-programadas) | Suponer avisos o procesos que no existen | No forman parte del sistema | No aplica |
| 19 | [Interfaz](#19-interfaz-estado-y-errores) | Mostrar datos viejos o dar por fallido un cobro hecho | Respuestas inciertas tratadas aparte | Resuelto con límites |
| 20 | [Accesibilidad](#20-accesibilidad) | Personas que no pueden operar el sistema | Teclado, foco y mensajes anunciados | Parcial |
| 21 | [Rendimiento](#21-rendimiento) | Lentitud con muchos datos | Páginas, lotes y consultas acotadas | Parcial |
| 22 | [Contenedores y configuración](#22-contenedores-y-configuración) | Servicios expuestos o con permisos de más | Redes separadas y arranque comprobado | Parcial |
| 23 | [Observabilidad](#23-observabilidad) | Enterarse tarde de un fallo o abuso | Estado de salud y eventos en registros | Parcial |
| 24 | [Pruebas e integración continua](#24-pruebas-e-integración-continua) | Cambios que rompen lo que ya funcionaba | Pruebas en cuatro niveles | Parcial |

Las rutas citadas llevan al archivo. Una prueba se nombra como `Archivo.caso`. Los códigos H y RA son los de los [hallazgos](../seguridad/hallazgos.md) y los [riesgos aceptados](../seguridad/riesgos-aceptados.md).

## Cálculo financiero

### 1. Exactitud del dinero y redondeo

**Qué se evaluó.** Que el cronograma sume exactamente el capital aprobado, y que cobrarlo completo deje el saldo en cero.

**Por qué importaba.** Los números de punto flotante no representan bien los centavos, y redondear cada cuota acumula una diferencia.

**Cómo se resolvió.** El servidor calcula con `BigDecimal` y la base guarda `DECIMAL(19,2)`. La cuota y el interés de cada mes se redondean a dos decimales, con la mitad hacia arriba. La última cuota absorbe la diferencia. El servidor también rechaza cualquier cronograma cuyo capital no sume el aprobado, y entrega ya calculados los importes que muestra la interfaz.

**Evidencia.**

- Código: [`FrenchAmortizationCalculator`], [`MonthlyInterest`] y [`PrincipalBreakdown`].
- `acceptanceCase`, en [`FrenchAmortizationCalculatorTest`]: Q10,000.00 a 12 meses y 12 % anual dan once cuotas de Q888.49, una de Q888.47 y Q661.86 de interés.
- [`LoanLifecyclePropertiesTest`]: 294 combinaciones de monto, plazo y tasa. En todas, el capital suma lo aprobado y los pagos parciales dejan el saldo en cero.

**Límite conocido.** El sistema trabaja solo en quetzales y con tasa fija, según el alcance acordado.

### 2. Calendario y atraso

**Qué se evaluó.** Las fechas de vencimiento en meses cortos, el cambio de día y el momento en que una cuota pasa a estar en atraso.

**Por qué importaba.** El servidor guarda los instantes en UTC. A las 23:59 en Guatemala ya es el día siguiente en UTC, y un préstamo al día podría figurar en atraso.

**Cómo se resolvió.** La fecha de negocio sale de un único reloj con la zona `America/Guatemala`. Cada vencimiento se calcula desde la fecha de desembolso, no desde el anterior: un préstamo del 31 de octubre vence el 30 de noviembre y después el 31 de diciembre. Una cuota está en atraso a partir del día siguiente a su vencimiento. El atraso se calcula al consultar, no se guarda.

**Evidencia.**

- Código: [`ClockConfig`] y [`PaymentWindow`].
- `dueDatesFromDay31UseTheOriginalDate` y `dueDatesInLeapFebruary`, en [`FrenchAmortizationCalculatorTest`].
- `installmentIsOverdueTheDayAfter`, en [`ScheduleBalanceCalculatorTest`], y `theDayIsTheOneOfGuatemala`, en [`LoanQueriesIT`].

**Límite conocido.** No se cobran mora ni penalizaciones: quedaron fuera del alcance. Tampoco se ajustan los vencimientos a días hábiles.

### 3. Liquidación, abonos y reversos

**Qué se evaluó.** El importe de cada operación, su efecto en las cuotas y si se puede deshacer sin perder el historial.

**Por qué importaba.** Estas operaciones cambian el interés futuro y el plazo. Un error afecta a todas las cuotas siguientes.

**Cómo se resolvió.**

| Operación | Regla |
|---|---|
| Pago normal | Cubre lo vencido y la cuota en curso, de la más antigua a la más reciente y primero el interés. No adelanta cuotas |
| Liquidación | Cobra lo vencido, lo pendiente de la cuota en curso y el capital posterior sin su interés. El cajero confirma el importe exacto; si cambió, se rechaza |
| Abono a capital | Exige estar al día y tener pagada la cuota en curso. Mantiene la cuota mensual y acorta el plazo |
| Reverso | Solo el último pago vigente, con motivo y a cargo del supervisor. Es un registro nuevo: el pago original no se edita ni se borra |

Un abono cierra las cuotas anteriores y abre otra versión del cronograma, de modo que la versión previa se conserva. Las reglas completas están en [Fase 2](../FASE2.md#7-reverso-de-pagos-y-liquidación-anticipada).

**Evidencia.**

- Código: [`OldestFirstPaymentDistributor`], [`SettlementCalculator`], [`PrepaymentCalculator`] y [`ReversalRecorder`].
- `anyTermIsSettledInAnyMonth`, en [`SettlementCalculatorTest`], y `anyTermIsShortenedInAnyMonth`, en [`PrepaymentCalculatorTest`].
- [`ReversalPropertiesTest`]: aplica secuencias aleatorias de pagos y liquidaciones, las revierte y comprueba que cada estado anterior se recupera.
- Con SQL Server: `aPrepaymentShortensTheScheduleAndItsReversalRestoresIt`, en [`PrepaymentIT`], y `aReversedSettlementRestoresTheLoanAndItCanBePaidAgain`, en [`ReversalAndSettlementIT`].

**Límite conocido.** Para corregir un pago antiguo hay que revertir antes los posteriores. Un reverso no se deshace: se registra un pago nuevo.

## Consistencia de las operaciones

### 4. Operaciones simultáneas

**Qué se evaluó.** Qué ocurre si dos personas actúan a la vez sobre la misma solicitud, préstamo o cliente.

**Por qué importaba.** Sin control se podrían crear dos préstamos, superar el máximo de un cobro o aprobar un préstamo a un cliente que se está eliminando.

**Cómo se resolvió.** Cada operación bloquea sus filas en la base antes de comprobar nada, siempre en el mismo orden: clave de la operación, cliente, solicitud o préstamo. Las ediciones y las decisiones comprueban además la versión del registro. Si SQL Server cancela una transacción porque dos se bloquean entre sí (interbloqueo), se repite completa hasta cinco veces.

| Caso simultáneo | Resultado comprobado | Prueba |
|---|---|---|
| Dos aprobaciones y un rechazo | Gana una; las otras reciben 409. Un préstamo como máximo | `onlyOneOfSeveralSimultaneousDecisionsWins`, en [`ApplicationIT`] |
| Dos pagos que juntos superan el máximo | Uno se acepta y el otro recibe 422 | `simultaneousPaymentsDoNotExceedTheMaximum`, en [`PaymentConcurrencyIT`] |
| Dos reversos del mismo pago | Uno se acepta y el otro recibe 409 | `onlyOneOfTwoSimultaneousReversalsIsAccepted`, en [`PaymentConcurrencyIT`] |
| Dos personas toman la misma solicitud | Una la obtiene y queda un solo registro en el historial | `onlyOneOfTwoPeopleTakesTheApplication`, en [`AssignmentIT`] |
| Aprobar y eliminar al cliente | Se cumple una operación o la otra, nunca ambas | `approvalAndDeletionOfTheSameClientExcludeEachOther`, en [`ClientDeletionIT`] |

**Evidencia en el código.** [`PaymentRecorder`], [`ApplicationAccess`], [`ClientRepository`] y [`RetryOnDeadlock`].

**Límite conocido.** Si el interbloqueo persiste, la persona recibe un conflicto y debe repetir. La espera por la fila de un préstamo o un cliente no tiene un plazo propio en el servidor; sí lo tienen la clave de la operación (5 segundos) y los envíos del portal (10 segundos).

### 5. Cobros repetidos (idempotencia)

**Qué se evaluó.** Qué pasa si el servidor registra un pago pero la respuesta no llega al cajero, y este vuelve a intentarlo.

**Por qué importaba.** El cajero no puede distinguir un pago perdido de uno registrado, y repetirlo cobraría dos veces.

**Cómo se resolvió.** Cada pago, abono, liquidación y reverso lleva una clave única. Si llega otra vez con los mismos datos, el servidor devuelve el resultado original; si llega con otros datos, responde 409. La clave se reserva al empezar, porque los pagos y los reversos están en tablas distintas. La interfaz guarda el intento sin respuesta en la pestaña y lo reintenta con la misma clave, también después de recargar.

**Evidencia.**

- Código: [`IdempotencyLock`], [`RequestHash`] y [`attemptStore.ts`].
- `simultaneousRetriesCreateASinglePayment`, en [`PaymentConcurrencyIT`]: seis envíos iguales a la vez dejan un pago y dan la misma respuesta.
- `retryOfTheLastPaymentReturnsItEvenIfTheLoanIsPaidOff`, en [`PaymentIT`].
- En el navegador, [`pagos.spec.js`] y [`operaciones.spec.js`] descartan la respuesta real y comprueban que se cobra una sola vez.

**Límite conocido.** La clave se pierde al cerrar la pestaña, al descartar el intento o si el navegador bloquea el almacenamiento. Queda entonces un aviso de pago reciente por el mismo monto, que pide confirmación. Es el riesgo RA-08: está mitigado, no aceptado.

### 6. Transacciones

**Qué se evaluó.** Si un fallo a mitad de una operación deja datos incompletos.

**Por qué importaba.** Una aprobación cambia la solicitud y crea el préstamo con todas sus cuotas. Un pago modifica el pago, su reparto, las cuotas y el préstamo.

**Cómo se resolvió.** Cada operación es una sola transacción: se guarda todo o nada. El módulo que abre el préstamo exige que ya exista la transacción de quien lo llama. El resultado se anota en el registro cuando la transacción ya terminó.

**Evidencia.** Las pruebas provocan un fallo después de escribir y comparan la base antes y después: `aFailureAfterWritingRevertsEverything`, en [`PaymentRollbackIT`]; `aFailureOpeningTheLoanRevertsTheWholeApproval`, en [`ApplicationIT`], y `aFailureHalfwayDeletesNothing`, en [`ClientDeletionIT`].

## Datos

### 7. Modelo de datos, restricciones e índices

**Qué se evaluó.** Si la base rechaza por sí misma los datos imposibles, y qué puede hacer la cuenta con la que se conecta la aplicación.

**Por qué importaba.** La base es la última defensa ante un error del programa. En la primera revisión, la cuenta de la aplicación podía modificar pagos ya confirmados (H-14).

**Cómo se resolvió.**

- **Unicidad:** un documento por cliente activo, un préstamo por solicitud, un reverso por pago y una clave por operación.
- **Reglas:** montos positivos, estados coherentes con lo pagado, interés cobrado antes que el capital y ninguna solicitud aprobada sin cliente.
- **Borrado:** ninguna clave foránea borra en cascada. Un cliente sin préstamos se elimina con sus solicitudes; uno con préstamos pagados se oculta y conserva su historial; uno con saldo no se puede eliminar.
- **Índices:** para el buzón, las solicitudes por cliente, los pagos por préstamo y las cuotas vigentes.
- **Permisos:** la cuenta de la aplicación solo lee e inserta pagos, repartos y reversos. No puede editarlos ni borrarlos, ni cambiar la estructura.

El esquema completo está en los [diagramas](README.md#diagramas), y las reglas que quedan fuera de la base, en el [detalle del modelo](../diagrama-er.md).

**Evidencia.** [`V1__esquema.sql`], [`V3__permisos.sql`], [`SchemaMigrationIT`], [`ApplicationPermissionsIT`] y [`ClientDeletionIT`].

**Límite conocido.** Una regla que abarca varias filas no se puede expresar en estas restricciones y la garantiza la aplicación; por ejemplo, que el reparto sume el importe del pago. El detalle del modelo enumera esas reglas. La cuenta de la aplicación sí puede actualizar préstamos y cuotas, porque lo necesita para cobrar.

### 8. Migraciones V1 a V8

**Qué se evaluó.** Si una base de la fase 1 con datos se actualiza a la fase 2 sin perderlos ni alterarlos.

**Por qué importaba.** La fase 2 añade columnas obligatorias y cambia reglas sobre tablas que ya tienen préstamos y pagos.

**Cómo se resolvió.** Flyway aplica en orden los [scripts](../../backend/src/main/resources/db/migration) con una cuenta propia, y anota la suma de cada uno para detectar cambios. Hibernate, la biblioteca de acceso a datos, solo comprueba que el esquema coincide. Los datos de demostración llevan un historial aparte y son opcionales.

| Versión | Contenido |
|---|---|
| V1 a V3 | Esquema, producto inicial y permisos por tabla |
| V4 | Buzón, modelos y condiciones copiadas a cada solicitud |
| V5 | Reversos y liquidación |
| V6 | Portal público: solicitudes sin cliente y datos declarados |
| V7 | Abonos a capital y versiones del cronograma |
| V8 | La versión del aviso de privacidad deja de ser obligatoria |

**Evidencia.** [`InboxUpgradeIT`] parte de una base anterior con datos y comprueba el resultado: cada solicitud recibe las condiciones de su producto y cada liquidación, el interés que condonó. [`DemoDataIT`] valida los datos de demostración.

**Límite conocido.** No hay scripts para volver a una versión anterior: para deshacer una actualización hace falta una copia de seguridad previa. El proyecto no incluye un procedimiento de copias.

## Acceso y trazabilidad

### 9. Autenticación y sesión

**Qué se evaluó.** Tokens falsos, vencidos o de otro sistema; acceso después de cerrar sesión; contraseñas débiles, y el comportamiento si el servicio de identidad falla.

**Por qué importaba.** Un token firmado sigue siendo válido hasta que vence. En la primera revisión, uno robado servía hasta cinco minutos después de cerrar la sesión (H-09), y una sesión sin conexión podía sobrevivir al cierre (H-18, severidad media).

**Cómo se resolvió.** Keycloak gestiona las cuentas y la aplicación no guarda contraseñas. El inicio de sesión usa OpenID Connect con PKCE, una protección que impide usar un código interceptado. El servidor valida firma, emisor, audiencia y vencimiento y, además, pregunta a Keycloak en cada petición si la sesión sigue activa y qué roles conserva. Si Keycloak no responde en dos segundos, se deniega el acceso.

Las contraseñas exigen 12 caracteres y no pueden estar entre 10,000 comunes. Cinco fallos seguidos bloquean la cuenta un minuto, con aumento si continúan.

**Evidencia.**

- Código y configuración: [`ActiveSessionAuthentication`], [`SessionIntrospection`], [`SigningKeys`] y [`loans-realm.json`].
- [`TokenValidationTest`], [`TokenSourceIT`], [`SessionCheckIT`] y [`RealmFileTest`].
- En el navegador, [`sesion.spec.js`].

**Límite conocido.** Sin Keycloak, la aplicación interna no funciona. El token de renovación se puede reutilizar mientras dure la sesión (RA-09, aceptado). Quien conozca un nombre de usuario puede bloquear su cuenta temporalmente repitiendo fallos. No hay un segundo factor obligatorio.

### 10. Autorización y separación de funciones

**Qué se evaluó.** Que cada operación solo responda a los roles previstos, incluso si se llama al servidor sin pasar por la interfaz.

**Por qué importaba.** Ocultar un botón no impide usar la operación.

**Cómo se resolvió.** Los permisos se definen en un solo archivo y todo lo que no figura en él se deniega. Hay tres roles: oficial de créditos, cajero y supervisor. Solo el cajero cobra; solo el supervisor revierte pagos, elimina clientes, reasigna solicitudes y administra modelos. Una solicitud solo la verifica o decide quien la tiene asignada.

**Evidencia.**

- Código: [`SecurityConfig`].
- [`RoleMatrixIT`] prueba las operaciones con cada rol, comprueba que una denegación no cambia la base y compara la matriz con el [contrato de la API](../openapi.yaml).
- [`RouteInventoryIT`] falla si aparece una ruta que no está en el contrato.
- `onlyTheAssigneeDecides`, en [`AssignmentIT`], y [`permisos.spec.js`] en el navegador.

**Límite conocido.** No se impide que una misma persona registre a un cliente, cree su solicitud y la apruebe (RA-01). Quien reúna los roles de cajero y supervisor puede cobrar y revertir su propio cobro. El sistema guarda quién hizo cada paso, pero el control es organizativo: no asignar juntos esos roles. Todo el personal puede consultar a todos los clientes (RA-02).

### 11. Auditoría y registros

**Qué se evaluó.** Si se puede saber quién hizo cada operación sin dejar datos personales en los registros.

**Por qué importaba.** Un reclamo exige reconstruir los hechos, y los registros suelen quedar al alcance de más personas que la base.

**Cómo se resolvió.** La base guarda quién creó cada registro, quién decidió, cobró, revirtió, verificó y dio de baja, y conserva el historial de responsables de cada solicitud. Los registros anotan operación, usuario, identificador y resultado. No incluyen nombres, documentos, motivos, códigos de seguimiento, claves ni tokens. Los cambios de un modelo anotan las condiciones anteriores y las nuevas.

**Evidencia.** [`SafeLoggingIT`] ejecuta las operaciones con textos marcados y comprueba que ninguno llega al registro, y que una petición no puede falsificar líneas. También, `theCatalogHasTheContractShapeAndLogsEachChange`, en [`InboxAndCatalogWebTest`].

**Límite conocido.**

- La edición de los datos de un cliente no deja constancia de quién la hizo ni de los valores anteriores.
- Las consultas no se registran con usuario.
- Los valores anteriores de un modelo y el borrado físico de un cliente solo constan en los registros, no en la base.

## Portal público

### 12. Portal público

**Qué se evaluó.** Qué puede hacer una persona sin cuenta: averiguar quién es cliente, adivinar códigos, saturar el servicio o conseguir un préstamo sin identificarse.

**Por qué importaba.** Es la única parte abierta del sistema y la que recibe datos personales de desconocidos.

**Cómo se resolvió.**

| Riesgo | Control |
|---|---|
| Averiguar quién es cliente | El envío no consulta clientes y la respuesta es igual en ambos casos |
| Adivinar un código de seguimiento | 26 caracteres aleatorios, equivalentes a 130 bits. Solo se guarda su resumen criptográfico |
| Envíos en exceso | Por IP: 3 por minuto, con una ráfaga de 10. Consultas de código: 10 por minuto, con una ráfaga de 20 |
| Acumulación de solicitudes | Con 500 sin atender, el portal deja de recibir. El tope se puede configurar |
| Esperas que ocupan el servidor | Cada envío dispone de 10 segundos, incluidos sus reintentos |
| Envío repetido por falta de respuesta | La misma clave no crea otra solicitud: entrega un código nuevo y anula el anterior |
| Préstamo sin identificación | No se puede aprobar sin que el personal verifique la identidad y vincule a un cliente. La base también lo exige |

El portal se descarga aparte de la aplicación interna, no inicia sesión y no guarda nada en el navegador.

**Evidencia.**

- Código: [`PortalService`], [`SubmissionRecorder`], [`TrackingCode`] y [`nginx.conf`].
- [`PortalIT`]: respuesta idéntica exista o no el cliente, tope, envíos simultáneos y plazo.
- [`PortalContentionIT`]: un envío retenido no detiene al personal ni las consultas de otros visitantes.
- [`SubmissionTimeoutTest`], [`portal.test.tsx`] y, en el navegador, [`portal.spec.js`].

**Límite conocido.** Los dos primeros se aceptaron **solo para el entorno local** y deben resolverse antes de publicar el portal en Internet:

- **Envíos automáticos (RA-11).** Un visitante puede llenar el tope en unas 2 horas y 45 minutos y cerrar el portal a los demás. Hace falta una prueba contra automatización o confirmar el correo.
- **Límites compartidos (RA-12).** Detrás de otro intermediario, todas las personas pueden contar como una sola dirección.
- Los límites de Nginx del portal no se midieron en ejecución.
- El tope puede superarse por unas pocas solicitudes simultáneas, y el plazo de 10 segundos no incluye la espera por una conexión libre a la base (H-27).
- Si el documento declarado no coincide con el del cliente, se advierte y se registra, pero no se impide vincularlos (H-25).

### 13. Borrado de datos del portal

**Qué se evaluó.** Si se pueden borrar los datos de una persona cuya solicitud se rechazó sin llegar a ser cliente.

**Por qué importaba.** Esos datos no pertenecen a ningún cliente, y ninguna operación de la aplicación los borraba (H-24).

**Cómo se resolvió.** Hay un [procedimiento manual](../seguridad/borrado-solicitudes.md) para quien administra la base. Borra una sola solicitud, únicamente si está rechazada y sin vincular; ante cualquier diferencia, no borra nada.

**Evidencia.** [`ApplicationErasureIT`] ejecuta el mismo bloque que muestra el procedimiento. Comprueba que borra solo la solicitud indicada, que respeta las demás y que un fallo deshace todo.

**Límite conocido.** No hay un plazo de conservación ni un borrado automático, y las copias de seguridad conservan los datos hasta que caducan. El aviso de privacidad se retiró por decisión de la persona responsable, así que el portal no informa del uso de los datos ni de cómo pedir su borrado. **Antes de recibir datos de clientes reales hay que consultar con el área legal qué debe informar.**

## Seguridad web

### 14. Validación de entradas

**Qué se evaluó.** Inyección de código en la base o en la pantalla, campos que el usuario no debería enviar, números extremos y caracteres invisibles.

**Por qué importaba.** Quien usa el servidor directamente puede enviar cualquier contenido. La primera revisión encontró que se aceptaban textos con caracteres ocultos (H-03) y que algunos parámetros ilegibles causaban un error interno (H-02).

**Cómo se resolvió.** Las consultas usan parámetros. Cada operación acepta una lista cerrada de campos y rechaza los demás, de modo que nadie puede enviar la tasa, el estado o el autor. Los textos no admiten caracteres de control ni contenido que se vea vacío. React muestra los datos como texto, y una regla del análisis de código prohíbe insertar HTML. Los errores no revelan detalles internos.

**Evidencia.** [`SafeText`], [`GlobalExceptionHandler`] y [`HostileInputIT`], con los casos `injectedSearchesAreOnlyText`, `fieldsSetByTheServerAreRejected` y `hiddenCharactersAreRejectedInEveryText`.

**Límite conocido.** Algunas marcas invisibles en medio de un nombre se admiten, por lo que dos nombres distintos pueden verse iguales. El documento sigue identificando al cliente.

### 15. Nginx, cabeceras y política de contenido

**Qué se evaluó.** Las cabeceras de seguridad, los límites de peticiones y la exposición del servidor de la aplicación.

**Por qué importaba.** Nginx es la entrada única a la interfaz y a la API. En la primera revisión, el servidor publicaba además un puerto propio que evitaba los límites (H-13).

**Cómo se resolvió.**

- La política de seguridad de contenido (CSP) solo permite programas del propio sitio e impide mostrarlo dentro de otra página.
- El cuerpo de una petición admite 64 KB; un envío del portal, 8 KB. La API interna admite 20 peticiones por segundo por IP.
- El servidor de la aplicación ya no publica ningún puerto.
- Nginx no registra los parámetros de búsqueda, que pueden llevar nombres o documentos.

**Evidencia.** [`nginx.conf`] y [`docker-compose.yml`]. En la fase 1 se midieron el límite de tamaño y el de peticiones, con el resultado en los [hallazgos](../seguridad/hallazgos.md#4-controles-de-seguridad_owaspmd). Los 26 recorridos del navegador fallan ante una violación de la CSP ([`test.js`]). El [análisis pasivo con ZAP](../seguridad/zap.md), una herramienta de OWASP, terminó sin fallos en la fase 1.

**Límite conocido.**

- **ZAP no se repitió sobre la fase 2**, que cambió la configuración de Nginx y la interfaz.
- **No hay HTTPS.** Fuera de un equipo local es obligatorio. Las direcciones locales están escritas en el código de la interfaz, en la CSP, en la configuración de Keycloak y en Docker Compose, así que publicar el sistema exige cambiarlas en todos esos sitios.
- La CSP admite estilos en línea, que la biblioteca visual necesita (RA-05).
- Keycloak se publica aparte y no pasa por los límites de Nginx.
- La búsqueda lleva nombres o documentos en la dirección (RA-10, aceptado solo en local).

### 16. Secretos y dependencias

**Qué se evaluó.** Si hay credenciales en el repositorio o en su historia, y si los componentes tienen vulnerabilidades conocidas.

**Por qué importaba.** Una contraseña publicada sigue en la historia aunque se borre después.

**Cómo se resolvió.** Las contraseñas llegan por variables de entorno; el archivo que las contiene está excluido y el sistema no arranca si falta alguna. Las versiones son exactas, y las imágenes y las acciones de integración continua van fijadas por su resumen criptográfico. Hay [plazos de corrección](../DEPENDENCIAS.md) según la severidad, de 2 a 90 días.

**Evidencia.**

- [`.env.example`], [`docker-compose.yml`] y [versiones](../VERSIONES.md).
- gitleaks, que busca secretos: 0 avisos en toda la historia. Once falsos positivos están [exceptuados](../../.github/.gitleaksignore).
- `pnpm audit`, que revisa las bibliotecas de la interfaz: sin vulnerabilidades conocidas en la fase 1. No se repitió; la fase 2 no añade dependencias.

**Límite conocido.** **Las bibliotecas del servidor no tienen un resultado de vulnerabilidades:** el análisis con OWASP Dependency-Check no llegó a terminar. No se fijó una revisión periódica de dependencias. Las cuentas de demostración y las cuentas iniciales de administración deben retirarse antes de un uso real.

### 17. Revisión según OWASP ASVS

**Qué se evaluó.** Los 70 requisitos del nivel 1 de ASVS 5.0.0, el estándar de verificación de seguridad de aplicaciones de OWASP. También se contrastaron los riesgos de OWASP Top 10:2025 y API Security Top 10:2023.

**Por qué importaba.** Una lista externa evita revisar solo lo que ya se tuvo en cuenta.

**Resultado.**

| Cumple | No cumple | No aplica | No verificado |
|---|---|---|---|
| 46 | 10 | 11 | 3 |

Entre los que no se cumplen están la falta de HTTPS, las cuentas predeterminadas y la reutilización del token de renovación. La revisión de seguridad registró 28 hallazgos: ninguno crítico ni alto y dos medios, ambos corregidos.

**Evidencia.** [Lista ASVS](../seguridad/asvs.md) con la justificación de cada requisito, [hallazgos](../seguridad/hallazgos.md), [riesgos aceptados](../seguridad/riesgos-aceptados.md) y [modelo de amenazas](../seguridad/amenazas.md).

**Límite conocido.** La lista indica qué se verificó; no es una certificación. La mayoría de las filas describe la fase 1: en la fase 2 se revisaron de nuevo seis requisitos y ninguno cambió. El nivel 1 se eligió por el alcance del proyecto; un sistema bancario real debería aspirar al menos al nivel 2.

## Funciones ausentes

### 18. Correo y tareas programadas

Se comprobó en el código que **el sistema no envía correos ni ejecuta tareas programadas**. Las integraciones externas quedaron fuera del [alcance](../ESPECIFICACION.md#12-fases). El correo del cliente es solo un dato de contacto. En la práctica:

- El solicitante del portal no recibe avisos: consulta el estado con su código. Si lo pierde, no se puede recuperar.
- No hay recordatorios de pago.
- El atraso no depende de un proceso nocturno, porque se calcula al consultar.
- Ningún dato se borra ni se archiva solo.

## Interfaz

### 19. Interfaz, estado y errores

**Qué se evaluó.** Qué ve la persona cuando se pierde la conexión, vence la sesión u otra persona cambió el mismo registro.

**Por qué importaba.** Dar por fallido un cobro que sí se registró lleva a cobrar dos veces. Dejar datos en pantalla los expone en un equipo desatendido (H-10).

**Cómo se resolvió.**

- Una falta de respuesta o un error del servidor se trata como resultado desconocido, no como rechazo. Las operaciones que modifican datos nunca se reintentan solas.
- Ante un cambio ajeno, la pantalla conserva lo escrito y avisa antes de recargar.
- Al vencer la sesión se retiran los datos de la pantalla y de la memoria.
- Los errores del servidor aparecen junto al campo que los causó, en español.
- Si falla una página, el resto de la aplicación sigue disponible.

**Evidencia.**

- Código: [`queryClient.ts`], [`transport.ts`], [`errors.ts`], [`session.ts`] y [`PageErrorBoundary.tsx`].
- [`http.test.ts`], [`sessionEnd.test.tsx`], [`clients.test.tsx`] y [`payments.test.tsx`].

**Límite conocido.** Los recorridos se ejecutaron solo en Google Chrome. Si el portal pierde el código de seguimiento por una recarga, no puede mostrarlo otra vez.

### 20. Accesibilidad

**Qué se evaluó.** El uso con teclado, el orden del foco y el anuncio de mensajes a los lectores de pantalla.

**Por qué importaba.** El personal usa el sistema durante toda la jornada, y el portal está abierto a cualquier persona.

**Cómo se resolvió.** El foco pasa al título al cambiar de paso o de pantalla y los avisos se anuncian. El calendario de cuotas se recorre con las flechas y nombra cada estado, sin depender solo del color. Las animaciones respetan la preferencia de movimiento reducido.

**Evidencia.** [`InstallmentCalendar.tsx`], [`pageTitle.ts`] y [`theme.ts`]. Pruebas: «es una sola parada del tabulador y se recorre con las flechas», en [`installmentCalendar.test.tsx`]; «el foco pasa al título al cambiar de paso», en [`portal.test.tsx`], y la búsqueda con teclado, en [`AppLayout.test.tsx`].

**Límite conocido.** No consta una auditoría formal de accesibilidad (WCAG) ni pruebas con lectores de pantalla.

### 21. Rendimiento

**Qué se evaluó.** El comportamiento con muchos registros y el número de consultas a la base.

**Por qué importaba.** La primera revisión encontró que un cliente con más de unas 2,100 solicitudes dejaba de poder consultarse (H-01, severidad media), por un límite de SQL Server.

**Cómo se resolvió.** Las consultas grandes se dividen en lotes de 1,000. Un cliente admite cinco solicitudes en proceso como máximo. Los listados de clientes y el buzón se paginan en el servidor, hasta 100 filas. En la interfaz, cada página se descarga al abrirla y la búsqueda espera a que se deje de escribir.

**Evidencia.**

- Código: [`IdBatches`], [`PageQuery`] y [`routes.ts`].
- `noLoanIsLostWithManyApplications`, en [`HostileInputIT`], con 2,101 solicitudes, y `aClientWithThousandsOfApplicationsIsServed`, en [`LoanJourneyIT`], con más de 2,500.
- `theInboxIsPagedWithTheSameQueriesForOneOrMany`, en [`AssignmentIT`]: el número de consultas no crece con las filas.

**Límite conocido.** No se hicieron pruebas de carga ni se midieron tiempos con un volumen de datos realista. La búsqueda de clientes encuentra el texto en cualquier posición, lo que impide aprovechar el índice para localizarlo. Las solicitudes de un cliente se devuelven sin paginar.

## Operación

### 22. Contenedores y configuración

**Qué se evaluó.** Que el sistema arranque desde cero, que los servicios se alcancen solo cuando lo necesitan y que una configuración errónea se detecte pronto.

**Por qué importaba.** Un contenedor con permisos de más o en una red común facilita pasar de un servicio a otro.

**Cómo se resolvió.** Docker Compose levanta la base, Keycloak con su propia base, el servidor y Nginx, y espera a que cada uno esté listo. Hay cuatro redes: Nginx no llega a las bases de datos ni Keycloak a SQL Server. Los contenedores no pueden obtener privilegios nuevos, y los puertos se publican solo en el propio equipo. Un valor no válido en la configuración del portal impide arrancar.

**Evidencia.** [`docker-compose.yml`], [Dockerfile del servidor](../../backend/Dockerfile), [Dockerfile de la interfaz](../../frontend/Dockerfile) y `anInvalidVariablePreventsStarting`, en [`PortalConfigTest`]. El [estado de la entrega](../entrega.md) recoge el arranque desde un clon nuevo.

**Límite conocido.**

- **No se han construido las imágenes completas en la red del banco.** El arranque se comprobó con el servidor y la interfaz compilados fuera de los contenedores.
- La configuración es para uso local: Keycloak funciona en modo de desarrollo y la conexión a SQL Server acepta cualquier certificado (RA-04).
- No se evaluaron alta disponibilidad ni recuperación ante desastres.

### 23. Observabilidad

**Qué se evaluó.** Qué información hay para saber si el sistema funciona y para investigar un problema.

**Cómo se resolvió.** El servidor publica solo su estado de salud, sin detalles, y Docker lo consulta para saber si está listo. Las operaciones, los accesos rechazados y los fallos de comunicación con Keycloak quedan en los registros. Keycloak conserva 30 días los eventos de inicio de sesión.

**Evidencia.** `exposesOnlyHealth`, en [`ApplicationContextTest`]; `healthIsPublicAndShowsNoDetails`, en [`RouteInventoryIT`], y [`SafeLoggingIT`].

**Límite conocido.** No hay alertas automáticas (RA-07), métricas ni un registro centralizado. Un abuso o una caída se descubren cuando alguien revisa o avisa.

### 24. Pruebas e integración continua

**Qué se evaluó.** Si los cambios se comprueban a un nivel que detecte errores reales, y no solo con componentes simulados.

**Cómo se resolvió.** Las reglas de dinero se prueban aisladas; los bloqueos, permisos y restricciones, contra un SQL Server real; la interfaz, con una API simulada, y los flujos completos, en un navegador con todos los servicios.

| Nivel | Resultado en la versión entregada |
|---|---|
| Unitarias del servidor | 1,774, sin fallos |
| Integración con SQL Server | 1,878, sin fallos |
| Interfaz | 292, sin fallos |
| Recorridos completos en Chrome | 26, sin fallos |

El total incluye las variantes de cada caso: una misma prueba se ejecuta con muchos datos distintos.

La [integración continua](../../.github/workflows/ci.yml) está preparada para repetir estas pruebas, construir las imágenes y revisar dependencias, secretos e historia en cada cambio.

**Evidencia.** [Estado de la entrega](../entrega.md), [pruebas del servidor](../../backend/src/test/java/com/prestamos) y [recorridos](../../e2e/tests).

**Límite conocido.** **La integración continua no se ha ejecutado nunca en GitHub**; solo se validó su sintaxis. No se mide el porcentaje de código cubierto. Las pruebas de integración sustituyen a Keycloak por un servicio simulado; el real interviene en los recorridos del navegador.

## Lo que falta comprobar

| Comprobación | Situación | Cómo cerrarla |
|---|---|---|
| ZAP sobre la fase 2 | Solo se ejecutó en la fase 1 | Repetir el análisis con la versión 2.0.0 |
| Límites de Nginx de la fase 2 | Configurados, sin medir | Superarlos a propósito y confirmar la respuesta 429 |
| Construcción completa de las imágenes | Sin comprobar en la red del banco | Construir en una red que no filtre las descargas |
| Integración continua en GitHub | Nunca ejecutada | Publicar el repositorio y revisar la primera ejecución |
| Dependency-Check | Sin resultado | Ejecutarlo en la integración continua, a ser posible con una clave de NVD, la base pública de vulnerabilidades |
| HTTPS | Sin configurar ni probar | Preparar certificados y direcciones definitivas, y repetir los recorridos |

## Condiciones antes de usarlo con clientes reales

1. **HTTPS** en la aplicación y en Keycloak, con certificados válidos también hacia SQL Server y Keycloak fuera del modo de desarrollo.
2. **Control contra envíos automáticos** en el portal y límites basados en la dirección real de cada visitante.
3. **Consulta con el área legal** sobre lo que el portal debe informar de los datos, su conservación y su borrado.

Conviene resolver además las comprobaciones pendientes, retirar las cuentas de demostración, decidir sobre la separación de funciones, y establecer alertas y copias de seguridad.

[`.env.example`]: ../../.env.example
[`ActiveSessionAuthentication`]: ../../backend/src/main/java/com/prestamos/security/ActiveSessionAuthentication.java
[`AppLayout.test.tsx`]: ../../frontend/src/layout/AppLayout.test.tsx
[`ApplicationAccess`]: ../../backend/src/main/java/com/prestamos/applications/application/ApplicationAccess.java
[`ApplicationContextTest`]: ../../backend/src/test/java/com/prestamos/ApplicationContextTest.java
[`ApplicationErasureIT`]: ../../backend/src/test/java/com/prestamos/db/ApplicationErasureIT.java
[`ApplicationIT`]: ../../backend/src/test/java/com/prestamos/applications/ApplicationIT.java
[`ApplicationPermissionsIT`]: ../../backend/src/test/java/com/prestamos/db/ApplicationPermissionsIT.java
[`AssignmentIT`]: ../../backend/src/test/java/com/prestamos/applications/AssignmentIT.java
[`ClientDeletionIT`]: ../../backend/src/test/java/com/prestamos/clients/ClientDeletionIT.java
[`ClientRepository`]: ../../backend/src/main/java/com/prestamos/clients/persistence/ClientRepository.java
[`ClockConfig`]: ../../backend/src/main/java/com/prestamos/shared/time/ClockConfig.java
[`DemoDataIT`]: ../../backend/src/test/java/com/prestamos/db/DemoDataIT.java
[`FrenchAmortizationCalculatorTest`]: ../../backend/src/test/java/com/prestamos/loans/domain/FrenchAmortizationCalculatorTest.java
[`FrenchAmortizationCalculator`]: ../../backend/src/main/java/com/prestamos/loans/domain/FrenchAmortizationCalculator.java
[`GlobalExceptionHandler`]: ../../backend/src/main/java/com/prestamos/shared/error/GlobalExceptionHandler.java
[`HostileInputIT`]: ../../backend/src/test/java/com/prestamos/securitytests/HostileInputIT.java
[`IdBatches`]: ../../backend/src/main/java/com/prestamos/loans/application/IdBatches.java
[`IdempotencyLock`]: ../../backend/src/main/java/com/prestamos/payments/persistence/IdempotencyLock.java
[`InboxAndCatalogWebTest`]: ../../backend/src/test/java/com/prestamos/applications/api/InboxAndCatalogWebTest.java
[`InboxUpgradeIT`]: ../../backend/src/test/java/com/prestamos/db/InboxUpgradeIT.java
[`InstallmentCalendar.tsx`]: ../../frontend/src/loans/InstallmentCalendar.tsx
[`LoanJourneyIT`]: ../../backend/src/test/java/com/prestamos/loans/LoanJourneyIT.java
[`LoanLifecyclePropertiesTest`]: ../../backend/src/test/java/com/prestamos/payments/domain/LoanLifecyclePropertiesTest.java
[`LoanQueriesIT`]: ../../backend/src/test/java/com/prestamos/loans/LoanQueriesIT.java
[`MonthlyInterest`]: ../../backend/src/main/java/com/prestamos/loans/domain/MonthlyInterest.java
[`OldestFirstPaymentDistributor`]: ../../backend/src/main/java/com/prestamos/payments/domain/OldestFirstPaymentDistributor.java
[`PageErrorBoundary.tsx`]: ../../frontend/src/layout/PageErrorBoundary.tsx
[`PageQuery`]: ../../backend/src/main/java/com/prestamos/shared/web/PageQuery.java
[`PaymentConcurrencyIT`]: ../../backend/src/test/java/com/prestamos/payments/PaymentConcurrencyIT.java
[`PaymentIT`]: ../../backend/src/test/java/com/prestamos/payments/PaymentIT.java
[`PaymentRecorder`]: ../../backend/src/main/java/com/prestamos/payments/application/PaymentRecorder.java
[`PaymentRollbackIT`]: ../../backend/src/test/java/com/prestamos/payments/PaymentRollbackIT.java
[`PaymentWindow`]: ../../backend/src/main/java/com/prestamos/loans/domain/PaymentWindow.java
[`PortalConfigTest`]: ../../backend/src/test/java/com/prestamos/applications/application/PortalConfigTest.java
[`PortalContentionIT`]: ../../backend/src/test/java/com/prestamos/securitytests/PortalContentionIT.java
[`PortalIT`]: ../../backend/src/test/java/com/prestamos/applications/PortalIT.java
[`PortalService`]: ../../backend/src/main/java/com/prestamos/applications/application/PortalService.java
[`PrepaymentCalculatorTest`]: ../../backend/src/test/java/com/prestamos/payments/domain/PrepaymentCalculatorTest.java
[`PrepaymentCalculator`]: ../../backend/src/main/java/com/prestamos/payments/domain/PrepaymentCalculator.java
[`PrepaymentIT`]: ../../backend/src/test/java/com/prestamos/payments/PrepaymentIT.java
[`PrincipalBreakdown`]: ../../backend/src/main/java/com/prestamos/loans/domain/PrincipalBreakdown.java
[`RealmFileTest`]: ../../backend/src/test/java/com/prestamos/security/RealmFileTest.java
[`RequestHash`]: ../../backend/src/main/java/com/prestamos/payments/application/RequestHash.java
[`RetryOnDeadlock`]: ../../backend/src/main/java/com/prestamos/shared/persistence/RetryOnDeadlock.java
[`ReversalAndSettlementIT`]: ../../backend/src/test/java/com/prestamos/payments/ReversalAndSettlementIT.java
[`ReversalPropertiesTest`]: ../../backend/src/test/java/com/prestamos/payments/domain/ReversalPropertiesTest.java
[`ReversalRecorder`]: ../../backend/src/main/java/com/prestamos/payments/application/ReversalRecorder.java
[`RoleMatrixIT`]: ../../backend/src/test/java/com/prestamos/securitytests/RoleMatrixIT.java
[`RouteInventoryIT`]: ../../backend/src/test/java/com/prestamos/securitytests/RouteInventoryIT.java
[`SafeLoggingIT`]: ../../backend/src/test/java/com/prestamos/securitytests/SafeLoggingIT.java
[`SafeText`]: ../../backend/src/main/java/com/prestamos/shared/web/SafeText.java
[`ScheduleBalanceCalculatorTest`]: ../../backend/src/test/java/com/prestamos/loans/domain/ScheduleBalanceCalculatorTest.java
[`SchemaMigrationIT`]: ../../backend/src/test/java/com/prestamos/db/SchemaMigrationIT.java
[`SecurityConfig`]: ../../backend/src/main/java/com/prestamos/security/SecurityConfig.java
[`SessionCheckIT`]: ../../backend/src/test/java/com/prestamos/securitytests/SessionCheckIT.java
[`SessionIntrospection`]: ../../backend/src/main/java/com/prestamos/security/SessionIntrospection.java
[`SettlementCalculatorTest`]: ../../backend/src/test/java/com/prestamos/payments/domain/SettlementCalculatorTest.java
[`SettlementCalculator`]: ../../backend/src/main/java/com/prestamos/payments/domain/SettlementCalculator.java
[`SigningKeys`]: ../../backend/src/main/java/com/prestamos/security/SigningKeys.java
[`SubmissionRecorder`]: ../../backend/src/main/java/com/prestamos/applications/application/SubmissionRecorder.java
[`SubmissionTimeoutTest`]: ../../backend/src/test/java/com/prestamos/applications/api/SubmissionTimeoutTest.java
[`TokenSourceIT`]: ../../backend/src/test/java/com/prestamos/securitytests/TokenSourceIT.java
[`TokenValidationTest`]: ../../backend/src/test/java/com/prestamos/security/TokenValidationTest.java
[`TrackingCode`]: ../../backend/src/main/java/com/prestamos/applications/domain/TrackingCode.java
[`V1__esquema.sql`]: ../../backend/src/main/resources/db/migration/V1__esquema.sql
[`V3__permisos.sql`]: ../../backend/src/main/resources/db/migration/V3__permisos.sql
[`attemptStore.ts`]: ../../frontend/src/payments/attemptStore.ts
[`clients.test.tsx`]: ../../frontend/src/clients/clients.test.tsx
[`docker-compose.yml`]: ../../docker-compose.yml
[`errors.ts`]: ../../frontend/src/api/errors.ts
[`http.test.ts`]: ../../frontend/src/api/http.test.ts
[`installmentCalendar.test.tsx`]: ../../frontend/src/loans/installmentCalendar.test.tsx
[`loans-realm.json`]: ../../infra/keycloak/loans-realm.json
[`nginx.conf`]: ../../frontend/nginx.conf
[`operaciones.spec.js`]: ../../e2e/tests/operaciones.spec.js
[`pageTitle.ts`]: ../../frontend/src/shared/pageTitle.ts
[`pagos.spec.js`]: ../../e2e/tests/pagos.spec.js
[`payments.test.tsx`]: ../../frontend/src/payments/payments.test.tsx
[`permisos.spec.js`]: ../../e2e/tests/permisos.spec.js
[`portal.spec.js`]: ../../e2e/tests/portal.spec.js
[`portal.test.tsx`]: ../../frontend/src/portal/portal.test.tsx
[`queryClient.ts`]: ../../frontend/src/api/queryClient.ts
[`routes.ts`]: ../../frontend/src/routes.ts
[`sesion.spec.js`]: ../../e2e/tests/sesion.spec.js
[`session.ts`]: ../../frontend/src/auth/session.ts
[`sessionEnd.test.tsx`]: ../../frontend/src/auth/sessionEnd.test.tsx
[`test.js`]: ../../e2e/support/test.js
[`theme.ts`]: ../../frontend/src/theme.ts
[`transport.ts`]: ../../frontend/src/api/transport.ts
