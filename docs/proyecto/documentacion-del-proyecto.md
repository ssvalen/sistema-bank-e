# Sistema de gestión de préstamos

## 1. Descripción

El sistema es una aplicación web que administra préstamos personales desde la solicitud hasta el último pago. Permite registrar clientes, evaluar solicitudes, generar el calendario de cuotas, registrar cobros y consultar saldos. Incluye además un portal público donde una persona puede solicitar un préstamo sin crear una cuenta y consultar su avance con un código de seguimiento.

El análisis partió de tres riesgos propios de este proceso, que son la atención duplicada de una solicitud, el registro repetido de un pago y las diferencias en los saldos por cálculos hechos en lugares distintos. Las decisiones de este documento responden principalmente a esos riesgos.

| Usuario | Responsabilidad |
|---|---|
| Oficial de créditos | Registra clientes y solicitudes, y las aprueba o rechaza |
| Cajero | Registra pagos, abonos y liquidaciones |
| Supervisor | Realiza las tareas del oficial, reasigna solicitudes, administra modelos de préstamo, revierte pagos y elimina clientes |
| Solicitante | Envía su solicitud por el portal y consulta el estado |

## 2. Análisis funcional

### Clientes y solicitudes

Cada cliente se identifica con DPI o pasaporte, y un documento pertenece a un solo cliente activo. Un cliente puede tener hasta cinco solicitudes en proceso.

Las solicitudes llegan a un buzón compartido y un oficial toma cada una como responsable, con lo que se evita que dos personas trabajen el mismo caso. Las que provienen del portal requieren un paso adicional. Como en un formulario público es posible escribir el documento de otra persona, el responsable debe verificar la identidad y vincular la solicitud con un cliente antes de aprobarla.

La tasa y los límites provienen de un modelo de préstamo y se copian en la solicitud al registrarla. Un cambio posterior en el modelo no altera las condiciones ya ofrecidas.

Al eliminar un cliente se conserva su historial financiero. Si nunca tuvo préstamos se borra junto con sus solicitudes, si ya pagó todo deja de mostrarse y si tiene saldo la eliminación se rechaza.

### Cuotas y pagos

El calendario se calcula con el sistema francés de cuota fija. El siguiente ejemplo corresponde a Q10,000.00 a 12 meses con una tasa del 12 % anual.

| Cuota | Capital | Interés | Total | Saldo de capital |
|---|---:|---:|---:|---:|
| 1 | Q788.49 | Q100.00 | Q888.49 | Q9,211.51 |
| 2 | Q796.37 | Q92.12 | Q888.49 | Q8,415.14 |
| 3 a 11 | | | Q888.49 cada una | |
| 12 | Q879.67 | Q8.80 | Q888.47 | Q0.00 |
| **Total** | **Q10,000.00** | **Q661.86** | **Q10,661.86** | |

Los pagos se aplican a la cuota más antigua y cubren el interés antes que el capital. Se aceptan pagos parciales, hasta el total de lo atrasado más la cuota actual. Un excedente se rechaza para que el cliente defina su destino, ya sea un abono a capital o la liquidación.

El abono a capital mantiene la cuota y reduce el plazo, con lo que disminuye el interés total. La liquidación salda la deuda y condona el interés de las cuotas futuras.

Los pagos no se editan ni se eliminan. Un error se corrige con un reverso del supervisor, que aplica siempre sobre el último pago vigente porque cada pago se calcula a partir del saldo que dejó el anterior.

El sistema opera con pagos en efectivo, en quetzales y con tasa fija. El atraso es informativo y no genera recargos.

## 3. Arquitectura

![Arquitectura del sistema](diagramas/arquitectura.png)

El backend es un monolito modular con arquitectura hexagonal (Ports and Adapters). La elegí porque las reglas financieras son la parte más sensible del sistema y deben mantenerse estables aunque cambien la base de datos, la interfaz o el proveedor de identidad.

Está dividido en los módulos de clientes, solicitudes, préstamos, pagos y seguridad. Los módulos de negocio se organizan en API, aplicación, dominio y persistencia. La API recibe y valida las peticiones, la capa de aplicación coordina el caso de uso y su transacción, el dominio contiene las reglas y la persistencia se comunica con SQL Server.

Los módulos se comunican por medio de puertos. Al aprobar una solicitud, el módulo de solicitudes invoca el puerto que abre préstamos sin conocer cómo se generan las cuotas. Keycloak también está detrás de un puerto, por lo que en el backend reemplazarlo afectaría únicamente al módulo de seguridad.

Los cálculos de amortización, saldos y distribución de pagos son Java puro, sin dependencias de Spring ni de JPA. En clientes y solicitudes las entidades de dominio son también entidades JPA. En esos módulos predominan el registro y la consulta, y mantener dos modelos equivalentes con su mapeo habría aumentado la complejidad sin aportar mayor aislamiento a las reglas financieras.

El despliegue es único porque la aprobación de una solicitud y la creación del préstamo deben ser atómicas. Con una sola base de datos se resuelve con una transacción local, mientras que con microservicios requeriría coordinación distribuida.

### Patrones de diseño

El acceso a datos utiliza Repository, donde también se concentran los bloqueos de cada entidad. La amortización, el cálculo de saldos y la distribución de pagos aplican Strategy. Cada una tiene una implementación, y un método distinto se incorpora cumpliendo la misma interfaz.

La API intercambia DTO, de modo que la estructura de las tablas no forma parte del contrato público. Las cuotas y los resultados de los cálculos son Value Objects inmutables, y las dependencias se resuelven con Dependency Injection por constructor.

Los reversos siguen el patrón Compensating Transaction, que conserva el movimiento original y agrega otro que lo anula. Los cobros utilizan Idempotency Key, y la concurrencia se controla con Pessimistic Locking y Optimistic Locking.

El buzón de solicitudes es la excepción a la separación entre módulos. Combina datos de varios de ellos con filtros, orden y paginación, por lo que se resuelve con una consulta directa en la base de datos.

## 4. Tecnologías adicionales

El proyecto requería Java, Spring Boot, JPA, SQL Server, React y Docker Compose. Las siguientes tecnologías complementan esa base.

| Tecnología | Función |
|---|---|
| Keycloak y PostgreSQL | Identidad, sesiones y puestos del personal |
| Nginx | Entrega la interfaz, publica la API y limita las peticiones por IP |
| Flyway | Versiona la base de datos con scripts de T-SQL |
| MUI | Componentes visuales de React |
| TypeScript | Tipado estático de la interfaz |
| TanStack Query | Consulta y actualización de los datos del servidor |
| React Hook Form y React Router | Formularios y navegación |
| Vite y pnpm | Compilación y dependencias de la interfaz |
| OpenAPI | Contrato entre la interfaz y el backend |

### MUI

El sistema se opera a diario con formularios, tablas, diálogos y avisos, y un cajero necesita que todos se comporten igual. MUI aporta un sistema de diseño completo para React con ese comportamiento uniforme. Los colores, la tipografía y los espacios se definen en un tema central que comparten el sistema interno y el portal, por lo que la identidad visual es consistente y se modifica en un solo lugar.

También influyó la accesibilidad. Los componentes gestionan el foco, la navegación con teclado y los atributos ARIA, aspectos relevantes en una pantalla de caja que se usa de forma repetitiva. Además incluye la localización en español de sus textos y del selector de fechas.

Su adopción tiene dos costos, un mayor tamaño de descarga y la necesidad de permitir estilos en línea en la política de seguridad de contenido.

### TypeScript

La interfaz muestra importes, saldos y estados que provienen de la API. TypeScript convierte ese contrato en tipos que el compilador verifica. Si cambia un campo del préstamo y se actualiza su tipo, la compilación falla en cada pantalla que lo utiliza de forma incorrecta y el error no llega al usuario.

Los estados y los puestos están definidos como conjuntos cerrados de valores, así que una comparación con un estado inexistente se detecta al compilar. El modo estricto exige tratar los valores nulos, lo que evita mostrar un saldo antes de que se haya cargado. Con JavaScript estas verificaciones dependerían de revisiones manuales o se manifestarían durante el uso.

Los tipos no existen en tiempo de ejecución, por lo que el backend valida toda la información que recibe.

### Flyway y Nginx

Flyway aplica los cambios de la base de datos en orden y deja registro de cada versión. Hibernate se limita a validar que las tablas coincidan con las entidades, y así los índices, las restricciones y los permisos quedan definidos de forma explícita en T-SQL.

Nginx es el punto de entrada de la aplicación. Concentra las cabeceras de seguridad, el tamaño máximo de las peticiones y los límites por IP, que son más estrictos en el portal por ser público.

## 5. Autenticación y autorización con Keycloak

### Motivo de la elección

La autenticación protege información financiera y datos personales, por lo que se delegó en un servidor de identidad especializado basado en OAuth 2.0 y OpenID Connect. Keycloak centraliza las credenciales, las sesiones, la política de contraseñas y la protección contra intentos fallidos. La aplicación nunca recibe ni almacena la contraseña de un empleado.

Al utilizar protocolos estándar, Spring Security valida los tokens con su soporte para OAuth 2.0 y el proveedor podría sustituirse por otro compatible. Permite además incorporar un segundo factor o un directorio corporativo desde su configuración.

Keycloak guarda sus datos en un PostgreSQL propio, en una red separada. Las credenciales quedan aisladas de la base de datos financiera.

### Configuración

La configuración se define en un archivo que Keycloak importa al iniciar por primera vez, de forma que todos los ambientes parten del mismo estado. Las contraseñas y el secreto de la API se reciben como variables de entorno.

Se creó el realm `loans` y en él dos clientes para la aplicación. `loans-web` representa a la interfaz y es un cliente público, porque el código que se ejecuta en un navegador no puede guardar un secreto. `loans-api` representa al backend, es confidencial y usa su secreto para consultar el estado de las sesiones.

En `loans-web` está habilitado únicamente el flujo Authorization Code, con PKCE obligatorio y direcciones de retorno exactas. Los flujos implícito y de contraseña directa están deshabilitados porque exponen el token en la dirección o entregan la contraseña a la aplicación.

Los puestos son roles del cliente `loans-api`, con los nombres `OFFICER`, `CASHIER` y `SUPERVISOR`. El token incluye también a `loans-api` como audiencia, lo que permite al backend rechazar un token emitido para otra aplicación.

| Parámetro | Valor |
|---|---|
| Duración del token de acceso | 5 minutos |
| Cierre por inactividad | 30 minutos |
| Duración máxima de la sesión | 10 horas |
| Contraseña | 12 caracteres como mínimo, distinta del usuario y de la contraseña actual, y ausente de una lista de claves comunes |
| Intentos fallidos | Bloqueo temporal a partir de 5, con esperas de hasta 15 minutos |
| Registro público y recuperación de contraseña | Deshabilitados, las cuentas las administra la entidad |
| Eventos de acceso y administración | Registrados |

### Inicio de sesión

Cuando un empleado abre el sistema, la interfaz genera un verificador PKCE y redirige a la página de acceso de Keycloak, que usa un tema propio en español con la identidad visual de la aplicación. Después de validar las credenciales, Keycloak regresa al sistema con un código de un solo uso.

La interfaz intercambia ese código por los tokens y presenta el verificador original. PKCE impide que un código interceptado se utilice desde otro lugar, ya que sin el verificador no tiene validez. Al terminar, el empleado vuelve a la pantalla que había solicitado.

Los tokens se conservan solo en memoria. No se guardan en el almacenamiento del navegador, con lo que se reduce su exposición ante un script malicioso. Al recargar la página se recuperan mediante la sesión de Keycloak, sin pedir la contraseña de nuevo.

Antes de cada petición la interfaz comprueba la vigencia del token y lo renueva si le quedan menos de 30 segundos. Si la sesión venció, muestra un aviso y permite ingresar otra vez. El cambio de contraseña se realiza en Keycloak y el cierre de sesión termina también la sesión en el servidor de identidad.

### Validación en el backend

Cada petición del personal incluye el token en la cabecera `Authorization`. El backend verifica la firma con las claves públicas de Keycloak, el emisor, la audiencia y el vencimiento.

Un token firmado sigue siendo válido hasta que vence, aunque la sesión se haya cerrado o el empleado haya perdido su puesto. Para cubrir ese intervalo, el backend consulta a Keycloak en cada petición si la sesión continúa activa y qué roles conserva. Un rol retirado deja de tener efecto de inmediato.

Esta consulta agrega una llamada de red y hace que la operación del personal dependa de Keycloak. Si no responde en 2 segundos, la petición se rechaza. Acepté esa dependencia porque en un sistema financiero tiene prioridad impedir el acceso de una sesión revocada.

Los permisos se definen por ruta y puesto, y toda ruta sin una regla explícita se deniega. La interfaz oculta las opciones que no corresponden al puesto, pero la autorización se decide siempre en el backend. La aprobación y el rechazo exigen además ser el responsable de la solicitud.

En su primer acceso, el empleado se registra en la base de datos del sistema con su identificador de Keycloak y su nombre. Ese registro permite asociar cada aprobación, cobro y reverso con quien lo realizó, sin copiar credenciales.

El portal público no utiliza sesiones. Sus cuatro operaciones están separadas del resto y Nginx elimina cualquier token que se envíe a ellas.

## 6. Modelo de datos

![Tablas de la base de datos](diagramas/entidad-relacion.png)

| Tabla | Contenido |
|---|---|
| `client` | Clientes |
| `loan_product` | Modelos de préstamo |
| `loan_application` | Solicitudes |
| `applicant` | Datos declarados en el portal |
| `application_assignment` | Historial de responsables de cada solicitud |
| `loan` | Préstamos aprobados |
| `installment` | Cuotas |
| `payment` | Pagos, abonos y liquidaciones |
| `payment_allocation` | Distribución de cada pago entre las cuotas |
| `payment_reversal` | Reversos y sus motivos |
| `app_user` | Empleados que usan el sistema |

Las reglas esenciales también se exigen en la base de datos. Las restricciones impiden dos préstamos para una solicitud, dos reversos para un pago, montos negativos y cuotas pagadas con saldo. Las llaves foráneas no tienen borrado en cascada, para que una eliminación no afecte el historial de pagos. Los importes utilizan `DECIMAL(19,2)`.

Los índices responden a las consultas más frecuentes, como las solicitudes de un cliente, el buzón por responsable y los pagos de un préstamo. Dos índices únicos filtrados evitan repetir el documento entre clientes activos y el número de cuota dentro del calendario vigente, sin restringir los registros históricos.

Un abono cierra las cuotas futuras e inserta otras con una versión nueva. Las anteriores se conservan para poder restablecerlas si el abono se revierte.

La aplicación se conecta con un usuario que puede insertar y consultar pagos, sin permisos de `UPDATE` ni de `DELETE` sobre ellos. Las migraciones se ejecutan con un usuario distinto.

## 7. Idempotencia

Si la conexión se interrumpe después de confirmar un pago, el cajero no sabe si se registró y un reintento podría cobrarlo dos veces. Por ese motivo los pagos, abonos, liquidaciones, reversos y envíos del portal son idempotentes.

La interfaz genera una clave única por operación y la envía en la cabecera `Idempotency-Key`. El backend la guarda en la misma transacción que el pago, junto con una huella SHA-256 de los datos que lo definen. La huella distingue un reintento legítimo de una clave reutilizada con otros datos.

![Tablas con la clave de idempotencia y la huella de la operación](diagramas/huella-operacion.png)

Si la clave y la huella coinciden con un registro existente, se devuelve el resultado original. Si la clave existe con otra huella, se responde con un 409. La búsqueda se hace antes de validar el préstamo, para que el reintento del último pago recupere su recibo aunque la deuda ya esté saldada.

La interfaz conserva la clave en la pestaña hasta conocer el resultado, incluso al recargar. En el portal, un envío repetido conserva la solicitud y genera un código de seguimiento nuevo, ya que del anterior solo se almacena su hash.

## 8. Transacciones y concurrencia

### Transacciones

Cada caso de uso se ejecuta en una sola transacción. Al aprobar una solicitud, el cambio de estado, el préstamo y las cuotas se confirman o se deshacen juntos.

Los métodos internos que bloquean o modifican registros usan propagación `MANDATORY`, que produce un error si no hay una transacción abierta e impide confirmar una parte de la operación por separado. La sesión se valida con Keycloak antes de iniciar la transacción, para no retener bloqueos durante una llamada de red.

### Pessimistic Locking

El nivel de aislamiento es `READ COMMITTED`, el predeterminado de SQL Server. Este nivel permite que un saldo cambie entre su lectura y su escritura, por lo que las operaciones que dependen de un valor leído bloquean antes la fila. Aplicar `SERIALIZABLE` a todo el sistema habría aumentado las esperas y los deadlocks en operaciones sin conflicto.

Se utiliza `UPDLOCK`, que permite a otras transacciones leer la fila mientras se calcula y admite un solo propietario. Evita así el deadlock que se produce cuando dos transacciones comparten la lectura y después intentan actualizar.

Los datos se leen una vez concedido el bloqueo. Si llegan dos pagos de Q600.00 a un préstamo que admite Q888.49, el segundo espera, encuentra disponibles Q288.49 y se rechaza. La tabla muestra los bloqueos en el orden en que se solicitan.

| Operación | Bloqueos | Qué evita |
|---|---|---|
| Registrar una solicitud | Cliente | Pasar de cinco solicitudes en proceso |
| Vincular a un solicitante | Cliente y solicitud | Pasar de cinco solicitudes en proceso |
| Aprobar o rechazar | Cliente y solicitud | Que la misma solicitud se decida dos veces |
| Eliminar un cliente | Cliente | Borrarlo mientras se le aprueba un préstamo |
| Pagar, abonar o liquidar | Clave de idempotencia y préstamo | Cobrar dos veces o más del máximo |
| Revertir un pago | Clave de idempotencia, cliente y préstamo | Revertir dos veces o cobrar durante el reverso |
| Modificar un modelo | Modelo | Pisar los cambios de otra persona |

### Optimistic Locking

En las ediciones, bloquear la fila mientras una persona completa un formulario detendría a las demás. Los clientes, las solicitudes y los modelos tienen una columna de versión que la interfaz devuelve al guardar. Si cambió, el backend responde con un 409 y solicita cargar los datos actuales.

### Bloqueo de la clave de idempotencia

Una clave nueva todavía no tiene una fila que bloquear, y dos envíos simultáneos podrían comprobar a la vez que no existe. En el portal se usa `UPDLOCK` con `HOLDLOCK`, que bloquea el rango del índice donde se insertaría la clave.

En los cobros la clave debe ser única entre pagos y reversos, que están en tablas distintas. Un bloqueo de rango cubre una sola tabla, por lo que se utiliza `sp_getapplock` para reservar la clave por nombre. SQL Server libera ese bloqueo al terminar la transacción. Las restricciones únicas de cada tabla actúan como respaldo.

### Deadlocks y tiempos de espera

Todas las operaciones solicitan los bloqueos en el mismo orden, primero la clave de idempotencia, luego el cliente y después la solicitud o el préstamo. Aun así puede ocurrir un deadlock, porque SQL Server también bloquea entradas de los índices.

Ante el error 1205, la aplicación repite la transacción hasta cinco veces con una pausa breve y aleatoria. Cada intento abre una transacción nueva y vuelve a leer los datos. Si el conflicto continúa, se solicita al usuario repetir la operación.

Un cobro espera hasta 5 segundos por su clave. Un envío del portal dispone de 10 segundos en total, incluidos los reintentos, para limitar los recursos que ocupa un visitante.

## 9. Manejo de errores

Una excepción en un caso de uso provoca el rollback completo. Un manejador global la convierte en una respuesta con código y mensaje en español, sin detalles internos.

Solo se reintentan los deadlocks, que son transitorios. Una regla de negocio, como un pago superior al máximo, fallaría de nuevo y se informa directamente. Las violaciones de restricciones únicas se identifican por su nombre y se traducen. Si dos personas registran el mismo DPI al mismo tiempo, la segunda recibe el aviso de que el documento ya existe.

Cuando SQL Server confirma un pago y la respuesta se pierde, el rollback ya no es posible. La interfaz informa que el resultado está sin confirmar y permite reintentar con la misma clave para recuperar el recibo. En el portal, un tiempo agotado se responde con un 503 y el mismo tratamiento.

El resultado de cada cobro se escribe en el log al terminar la transacción, para que nunca aparezca como registrado un pago que se deshizo. Los logs no incluyen nombres ni documentos.
