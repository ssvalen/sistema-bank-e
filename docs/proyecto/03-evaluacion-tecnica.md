# Evaluación técnica

Este documento describe cómo se resolvieron las transacciones, la concurrencia, los errores y la integridad de los datos.

## Transacciones

Cada caso de uso se ejecuta en una sola transacción, delimitada en la capa de aplicación. Aprobar una solicitud cambia su estado, crea el préstamo y genera sus cuotas, y registrar un pago guarda el pago, su distribución y las cuotas actualizadas.

- Los componentes internos que bloquean o modifican registros usan la propagación `MANDATORY`, que falla si no existe una transacción abierta.
- La sesión se valida con Keycloak antes de abrir la transacción, para no retener bloqueos durante una llamada de red.
- La transacción termina antes de enviar la respuesta, por lo que una conexión lenta no prolonga los bloqueos.
- Las consultas se declaran de solo lectura.

## Concurrencia

Se mantuvo el nivel de aislamiento `READ COMMITTED`, predeterminado en SQL Server, con bloqueos explícitos en las operaciones que leen un valor, deciden con él y lo modifican. `SERIALIZABLE` en todo el sistema habría aumentado las esperas y los interbloqueos en operaciones sin conflicto.

### Bloqueo pesimista

Las operaciones críticas reservan la fila con `UPDLOCK`. Se eligió porque es compatible con las lecturas mientras se calcula y evita que dos transacciones obtengan el bloqueo compartido y después intenten convertirlo en exclusivo.

Los datos se leen después de obtener el bloqueo. Con un máximo de Q888.49 y dos pagos simultáneos de Q600.00, el segundo espera, encuentra disponibles Q288.49 y se rechaza.

| Operación | Bloqueos, en orden | Conflicto que evita |
|---|---|---|
| Aprobar o rechazar | Cliente y solicitud | Dos decisiones sobre la misma solicitud |
| Registrar una solicitud | Cliente | Superar las cinco solicitudes en proceso |
| Vincular a un solicitante | Cliente y solicitud | Superar las cinco solicitudes en proceso |
| Eliminar un cliente | Cliente | Eliminarlo mientras se aprueba un préstamo |
| Pagar, abonar o liquidar | Clave de idempotencia y préstamo | Cobros repetidos o superiores al máximo |
| Revertir un pago | Clave de idempotencia, cliente y préstamo | Dos reversos, o un pago durante el reverso |
| Modificar un modelo | Modelo | Reemplazar los cambios de otra persona |

### Bloqueo optimista

Clientes, solicitudes y modelos tienen una columna de versión. La interfaz la devuelve al guardar y, si cambió, el servidor responde 409. Se usa en las ediciones porque mantener un bloqueo mientras una persona completa un formulario detendría a las demás.

### Bloqueo de claves nuevas

Una clave de idempotencia que aún no existe carece de fila que bloquear. Se resolvió de dos formas.

- **Portal.** `UPDLOCK` con `HOLDLOCK` bloquea el intervalo del índice donde se insertaría la clave, lo que evita lecturas fantasma.
- **Pagos y reversos.** Comparten el espacio de claves en dos tablas, por lo que se usa un bloqueo de aplicación con `sp_getapplock`. Su propietario es la transacción, y se libera al confirmar o deshacer.

En ambos casos una restricción única en la base de datos actúa como respaldo.

### Interbloqueos

Todas las operaciones adquieren los bloqueos en el mismo orden, que es clave de idempotencia, cliente y después solicitud o préstamo.

Si SQL Server cancela una transacción con el error 1205, se repite completa hasta cinco veces con una pausa breve y aleatoria. El reintento envuelve a la transacción, de modo que cada intento vuelve a leer los datos. Si el conflicto persiste, se informa al usuario para que repita la operación.

### Tiempos de espera

La reserva de la clave en los cobros espera hasta 5 segundos. Los envíos del portal disponen de 10 segundos en total, incluidos los reintentos, para limitar los recursos que ocupa un visitante. La espera por un cliente o un préstamo no tiene un límite propio, un punto por definir antes de operar con carga alta.

## Manejo de errores

Toda excepción durante un caso de uso deshace la transacción completa. Un componente central la traduce a una respuesta con código y mensaje en español.

| Error | Tratamiento |
|---|---|
| Regla de negocio | Se deshace y se informa el motivo |
| Versión desactualizada | Responde 409 y solicita cargar los datos actuales |
| Interbloqueo | Se repite la transacción de forma automática |
| Violación de una restricción única | Se identifica la restricción por su nombre y se traduce a un error de negocio |
| Tiempo agotado en el portal | Responde 503 con resultado desconocido y permite reintentar con la misma clave |
| Error inesperado | Se deshace, se registra y se devuelve un mensaje general |

Solo se reintentan los errores transitorios, ya que una regla de negocio fallaría de nuevo.

El resultado de los cobros se registra en el log al terminar la transacción, para que refleje lo que quedó guardado. Los registros excluyen datos personales y los mensajes al usuario omiten detalles internos.

Cuando la base de datos confirma y la respuesta se pierde, la transacción ya no puede deshacerse. Ese caso lo cubre la clave de idempotencia.

## Diseño de la base de datos

- **Integridad.** Las restricciones únicas garantizan un préstamo por solicitud y un reverso por pago. Las de validación exigen montos positivos y estados congruentes con lo pagado.
- **Llaves foráneas.** Se definieron sin borrado en cascada para proteger el historial financiero.
- **Importes.** Se guardan como `DECIMAL(19,2)`.
- **Índices.** Cubren las solicitudes por cliente, el buzón por responsable y los pagos por préstamo. Al localizar una fila por su índice también se reduce la cantidad de registros bloqueados.
- **Índices únicos filtrados.** Permiten un solo cliente activo por documento y un solo número de cuota dentro del calendario vigente, sin afectar los registros históricos.
- **Versiones del calendario.** Un abono cierra las cuotas futuras y crea otras con una versión nueva, lo que permite revertirlo y conservar el historial.
- **Permisos.** La cuenta de la aplicación puede consultar e insertar pagos, sin permiso para modificarlos ni borrarlos. Los cambios de estructura utilizan otra cuenta.

## Seguridad

La API valida en cada petición la sesión y el puesto de la persona, y rechaza todo acceso que carezca de autorización expresa. Si el servicio de identidad deja de responder, el acceso del personal se suspende hasta que se recupere.

El portal público responde igual para un cliente existente que para una persona desconocida, con lo que protege la identidad de los clientes. El código de seguimiento es aleatorio y la base de datos guarda únicamente su resumen criptográfico.

Las consultas utilizan parámetros para impedir la inyección de código, y la API rechaza los campos que desconoce.

## Consideraciones para producción

La configuración actual está preparada para un ambiente local. Antes de operar con clientes reales se deben atender los siguientes puntos.

| Aspecto | Acción requerida |
|---|---|
| Comunicación | Habilitar HTTPS con certificados válidos |
| Portal público | Incorporar protección contra envíos automáticos |
| Datos personales | Definir con el área legal el aviso al solicitante, el tiempo de conservación y el procedimiento de eliminación |
| Cuentas | Retirar las cuentas de demostración |
| Continuidad | Establecer copias de seguridad, alertas y un plan de recuperación |
| Control interno | Definir si una misma persona puede registrar y aprobar una solicitud |
| Auditoría | Registrar quién modifica los datos de un cliente y sus valores anteriores |
