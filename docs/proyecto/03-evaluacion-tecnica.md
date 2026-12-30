# Evaluación técnica

## Transacciones

Cada caso de uso se ejecuta en una sola transacción que se abre en la capa de aplicación. Al aprobar una solicitud, el cambio de estado, el préstamo y sus cuotas se guardan juntos. Con un pago ocurre lo mismo con el movimiento, su distribución y las cuotas que actualiza.

Los componentes internos que bloquean o modifican registros se declararon con propagación `MANDATORY`. Si alguien los llama fuera de una transacción fallan de inmediato, y así evitamos que una parte de la operación se confirme por separado.

Procuramos que las transacciones duren poco. La sesión se consulta en Keycloak antes de abrirlas, para no retener bloqueos mientras se espera una llamada de red, y terminan antes de enviar la respuesta al navegador.

## Concurrencia

La base de datos trabaja con `READ COMMITTED`, el nivel predeterminado de SQL Server. Ese nivel no impide que un saldo cambie entre el momento en que se lee y el momento en que se escribe, por lo que las operaciones que dependen de un valor leído bloquean primero sus registros. Subir todo el sistema a `SERIALIZABLE` habría provocado esperas e interbloqueos incluso donde no hay conflicto.

### Bloqueo de registros

Antes de validar un cobro se reserva la fila del préstamo con `UPDLOCK`. Elegimos ese bloqueo porque permite que otros sigan consultando el préstamo mientras se calcula, y porque solo una transacción puede tenerlo. Con un bloqueo compartido, dos cobros podrían leer la misma fila y después esperarse mutuamente al intentar escribirla.

El orden importa. Los datos se leen una vez concedido el bloqueo, ya que durante la espera otra operación pudo haberlos cambiado. Si un préstamo admite Q888.49 y llegan dos pagos de Q600.00 al mismo tiempo, el segundo espera, encuentra que solo quedan Q288.49 y se rechaza.

La siguiente tabla resume qué se bloquea en cada operación y en qué orden.

| Operación | Bloqueos | Conflicto que evita |
|---|---|---|
| Registrar una solicitud | Cliente | Superar las cinco solicitudes en proceso |
| Vincular a un solicitante | Cliente y solicitud | Superar las cinco solicitudes en proceso |
| Aprobar o rechazar | Cliente y solicitud | Dos decisiones sobre la misma solicitud |
| Eliminar un cliente | Cliente | Eliminarlo mientras se le aprueba un préstamo |
| Pagar, abonar o liquidar | Clave de idempotencia y préstamo | Cobros repetidos o por encima del máximo |
| Revertir un pago | Clave de idempotencia, cliente y préstamo | Dos reversos o un pago durante el reverso |
| Modificar un modelo | Modelo | Sobrescribir los cambios de otra persona |

### Ediciones simultáneas

Para las ediciones usamos control de versiones. Una persona puede tardar varios minutos en completar un formulario y mantener la fila bloqueada todo ese tiempo detendría a los demás. Clientes, solicitudes y modelos tienen una columna de versión que la pantalla devuelve al guardar. Si ya no coincide, el servidor responde con un 409 y se pide cargar los datos actuales.

### Claves que todavía no existen

La clave de idempotencia planteó un problema distinto, porque la primera vez que llega no hay ninguna fila que bloquear. En el portal se resolvió agregando `HOLDLOCK`, con lo que SQL Server bloquea el espacio del índice donde se insertaría la clave y un segundo envío igual tiene que esperar.

En los cobros esa solución se quedaba corta. Los pagos y los reversos están en tablas distintas y una clave no debe repetirse en ninguna de las dos. Ahí se usa `sp_getapplock`, que reserva la clave por nombre y la libera cuando la transacción termina, se confirme o no. Las restricciones únicas de las tablas quedan como segunda defensa.

### Interbloqueos

Todas las operaciones toman los bloqueos en el mismo orden, primero la clave de idempotencia, luego el cliente y al final la solicitud o el préstamo. Esto reduce los interbloqueos, aunque no los elimina por completo, porque SQL Server también bloquea índices.

Cuando la base cancela una transacción con el error 1205, la aplicación la repite desde el principio, hasta cinco veces y con una pausa corta y aleatoria. El reintento está fuera de la transacción a propósito. Cada intento abre una nueva y vuelve a leer los datos, porque los del intento anterior pueden haber quedado desactualizados. Si el conflicto continúa, se pide al usuario que repita la operación.

### Tiempos de espera

Un cobro espera hasta 5 segundos por su clave. Los envíos del portal tienen 10 segundos en total, con los reintentos incluidos, para que un visitante no ocupe recursos de forma indefinida. La espera por un cliente o un préstamo todavía no tiene un límite propio y convendría definirlo antes de trabajar con una carga alta.

## Manejo de errores

Cualquier excepción dentro de un caso de uso deshace la transacción completa. Después, un componente central la convierte en una respuesta con un código estable y un mensaje en español, sin detalles internos.

No todos los errores se tratan igual. Un interbloqueo es pasajero y vale la pena repetirlo. Un pago por encima del máximo fallaría de nuevo, así que se informa el motivo y no se reintenta. Cuando la base rechaza un documento duplicado, la aplicación reconoce la restricción por su nombre y responde que ya existe un cliente con ese documento.

El caso más delicado es el resultado desconocido. Si se agota el tiempo de un envío del portal, el servidor responde con un 503 e indica que no pudo confirmarlo, y la interfaz permite repetirlo con la misma clave. También puede ocurrir que un pago se confirme en la base y la respuesta se pierda en el camino. En ese punto ya no hay nada que deshacer, y es la clave de idempotencia la que permite recuperar el recibo original.

El resultado de cada cobro se escribe en el log cuando la transacción ya terminó. Si se escribiera antes, podría aparecer como registrado un pago que después se deshizo. Los registros no incluyen nombres ni documentos.

## Diseño de la base de datos

La aplicación valida las reglas y la base de datos vuelve a exigir las más importantes. Hay restricciones que impiden dos préstamos para una solicitud, dos reversos para un pago, montos negativos o una cuota marcada como pagada con saldo pendiente. Las llaves foráneas no borran en cascada, ya que una eliminación accidental podría llevarse parte del historial financiero. Los importes se guardan como `DECIMAL(19,2)`.

Los índices responden a las consultas más usadas, que son las solicitudes de un cliente, el buzón de cada responsable y los pagos de un préstamo. En dos casos se usaron índices únicos filtrados. Uno garantiza que el documento no se repita entre clientes activos y permite registrar de nuevo a quien fue dado de baja. El otro evita cuotas duplicadas dentro del calendario vigente.

Ese calendario puede cambiar con un abono. Las cuotas futuras anteriores se cierran y se insertan las nuevas con otro número de versión, así que siempre es posible saber qué calendario estaba vigente y volver a él si el abono se revierte.

La cuenta que usa la aplicación puede insertar y consultar pagos, pero no tiene permiso para modificarlos ni borrarlos. Las migraciones se ejecutan con otra cuenta.

## Seguridad

La API comprueba en cada petición que la sesión siga activa y que el puesto permita la operación. Todo lo que no está autorizado de forma expresa se rechaza. Esto implica que, si Keycloak deja de responder, el personal no puede trabajar hasta que se recupere. Nos pareció preferible a aceptar sesiones sin verificar.

El portal da la misma respuesta sea o no cliente la persona, para que no pueda usarse para averiguarlo. El código de seguimiento es aleatorio y en la base solo se guarda su hash. Las consultas están parametrizadas y la API rechaza los campos que no reconoce.

## Pendiente para producción

La configuración actual es para un ambiente local. Para operar con clientes reales hace falta habilitar HTTPS, proteger el portal contra envíos automáticos y retirar las cuentas de demostración. Con el área legal hay que definir qué se le informa al solicitante sobre sus datos, cuánto tiempo se conservan y cómo se eliminan.

También quedan por establecer las copias de seguridad, las alertas y el plan de recuperación. En cuanto a control interno, conviene decidir si una misma persona puede registrar y aprobar una solicitud, y agregar un registro de quién modifica los datos de un cliente, que hoy no se guarda.
