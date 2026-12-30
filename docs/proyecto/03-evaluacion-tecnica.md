# Evaluación técnica

Este documento describe los aspectos técnicos que se analizaron para mantener la información correcta cuando varias personas trabajan a la vez o cuando ocurre una falla.

## Transacciones

Una transacción agrupa varios cambios en la base de datos para que se apliquen como una unidad. Al aprobar una solicitud se modifica su estado, se crea el préstamo y se generan todas sus cuotas. Si cualquiera de esos pasos falla, la base de datos deshace los anteriores y la solicitud continúa en proceso.

Las transacciones ofrecen cuatro garantías, conocidas como ACID.

| Garantía | Aplicación en el sistema |
|---|---|
| Atomicidad | Un pago, su distribución y la actualización de las cuotas se guardan juntos |
| Consistencia | La base de datos rechaza valores inválidos, como un pago negativo o dos préstamos para una misma solicitud |
| Aislamiento | Dos cobros simultáneos sobre un préstamo se procesan uno después del otro |
| Durabilidad | Un pago confirmado permanece aunque el servidor se reinicie |

### Límites de cada transacción

Cada operación del negocio abre una transacción al comenzar y la confirma al terminar. Las piezas internas, como la apertura del préstamo o el bloqueo de un cliente, exigen que ya exista una transacción en curso. De esta manera un error de programación que intente usarlas por separado se detecta de inmediato.

Las consultas se declaran de solo lectura. Las transacciones son breves y terminan antes de enviar la respuesta, por lo que una conexión lenta del usuario deja libres los registros.

La validación de la sesión con Keycloak ocurre antes de abrir la transacción del negocio. Así los bloqueos se conservan únicamente mientras se trabaja con la base de datos.

## Concurrencia

### El problema

Dos cajeros abren el mismo préstamo, que admite un pago máximo de Q888.49. Ambos leen ese límite y registran Q600.00 al mismo tiempo. Sin control, cada operación se consideraría válida por separado y juntas superarían el máximo. Además, la segunda escritura podría reemplazar el saldo calculado por la primera, un problema conocido como actualización perdida.

SQL Server trabaja por defecto con el nivel de aislamiento de lectura confirmada, llamado `READ COMMITTED`. Este nivel impide leer cambios sin confirmar, pero permite que un dato cambie entre su lectura y su escritura. Por ese motivo se agregaron bloqueos explícitos en las operaciones que leen un valor, deciden con él y luego lo modifican.

Elevar el aislamiento de todo el sistema a `SERIALIZABLE` habría aumentado las esperas y los interbloqueos, incluso en operaciones sin conflicto. Bloquear los registros precisos mantiene el resto disponible.

### Bloqueo pesimista de registros

Antes de validar un cobro, el sistema reserva la fila del préstamo. La segunda operación espera a que termine la primera, lee el saldo ya actualizado y vuelve a calcular el máximo permitido. En el ejemplo anterior se acepta el primer pago de Q600.00 y se rechaza el segundo porque solo quedan Q288.49 por recibir.

Se utiliza el bloqueo de actualización de SQL Server, `UPDLOCK`, solicitado a nivel de fila con `ROWLOCK`. Este bloqueo tiene dos propiedades útiles.

- Es compatible con las lecturas, de modo que otras personas pueden consultar el préstamo mientras se calcula el cobro. Al escribir se convierte en exclusivo hasta que termina la transacción, que es breve.
- Admite un solo propietario a la vez. Esto evita el interbloqueo típico en el que dos operaciones leen el mismo registro y después ambas intentan modificarlo.

Los datos se leen después de obtener el bloqueo. Leerlos antes llevaría a decidir con información que otra operación pudo haber cambiado durante la espera.

### Bloqueo optimista

La edición de un cliente puede tardar varios minutos. Mantener bloqueado el registro todo ese tiempo detendría a los demás, por lo que se utiliza un número de versión.

La pantalla recibe la versión junto con los datos y la devuelve al guardar. Si otra persona modificó el registro, la versión es distinta, el cambio se rechaza y el usuario recibe un aviso para cargar los datos actuales. Clientes, solicitudes y modelos de préstamo cuentan con esta protección.

Ambas técnicas se combinan. La versión detecta cambios ocurridos mientras una persona trabaja en la pantalla y el bloqueo ordena las operaciones que coinciden en el servidor.

### Qué se bloquea en cada operación

| Operación | Registros reservados, en orden | Qué evita |
|---|---|---|
| Aprobar o rechazar | Cliente y solicitud | Dos decisiones sobre la misma solicitud |
| Vincular a un solicitante | Cliente y solicitud | Superar las cinco solicitudes en proceso |
| Eliminar un cliente | Cliente | Borrarlo mientras se aprueba un préstamo |
| Pagar, abonar o liquidar | Identificador de la operación y préstamo | Cobros repetidos o superiores al máximo |
| Revertir un pago | Identificador de la operación, cliente y préstamo | Dos reversos o un pago nuevo durante la corrección |
| Modificar un modelo | Modelo | Reemplazar los cambios de otra persona |

### Registros que todavía no existen

Un bloqueo de fila protege registros existentes. En los envíos del portal hace falta reservar un identificador que aún no se ha guardado, ya que dos envíos iguales podrían comprobar a la vez que está libre.

En este caso se agrega `HOLDLOCK`, que hace que SQL Server bloquee el intervalo del índice donde se insertaría el identificador. El segundo envío espera y encuentra después el registro creado por el primero. La inserción de una fila que otra transacción ya había comprobado como inexistente se conoce como lectura fantasma.

Los pagos y los reversos se guardan en tablas distintas y comparten el espacio de identificadores. Un bloqueo de fila o de índice cubriría una sola tabla, por lo que se utiliza un bloqueo de aplicación de SQL Server mediante `sp_getapplock`. Se reserva un nombre formado con el identificador y la base de datos lo libera al terminar la transacción, tanto si se confirma como si se deshace.

### Interbloqueos

Un interbloqueo ocurre cuando dos operaciones se esperan mutuamente. La primera tiene el cliente y necesita el préstamo, mientras la segunda tiene el préstamo y necesita el cliente. SQL Server detecta el ciclo, cancela una de ellas con el error 1205 y permite continuar a la otra.

Para reducir su frecuencia, todas las operaciones reservan los registros en el mismo orden. Primero el identificador de la operación, después el cliente y por último la solicitud o el préstamo.

Aun con ese orden pueden aparecer por la forma en que la base de datos utiliza los índices. Cuando sucede, el sistema repite la transacción completa hasta cinco veces, con una pausa breve y ligeramente aleatoria para evitar que las mismas operaciones vuelvan a coincidir. Repetirla desde el principio es seguro porque la base de datos ya deshizo todos los cambios del intento anterior.

### Tiempos de espera

La reserva del identificador de un cobro espera hasta cinco segundos. Un envío del portal dispone de diez segundos en total, incluidos sus reintentos, para que un visitante conserve los recursos del servidor durante un tiempo limitado.

La espera por un cliente o un préstamo carece de un límite propio. Al ser transacciones breves la espera habitual es corta, aunque en un entorno con mucha carga convendría definir un tiempo máximo.

## Manejo de errores en las transacciones

### Cómo se clasifican

| Tipo de error | Ejemplo | Tratamiento |
|---|---|---|
| Regla del negocio | El pago supera el máximo | Se deshace la transacción y se explica el motivo |
| Cambio de otra persona | La solicitud ya fue aprobada | Se deshace la transacción y se pide actualizar los datos |
| Temporal de la base de datos | Interbloqueo | Se deshace y se repite de forma automática |
| Restricción de la base de datos | Documento duplicado | Se identifica la restricción y se traduce a un mensaje comprensible |
| Resultado desconocido | Se agotó el tiempo al enviar una solicitud | Se informa la duda y se permite reintentar con el mismo identificador |
| Inesperado | Falla interna | Se deshace, se registra y se muestra un mensaje general |

### Principios aplicados

Cualquier error durante una operación deshace la transacción completa. Los errores llegan hasta el punto donde se delimita la transacción, de forma que ningún paso intermedio los oculta y deja cambios parciales.

El reintento envuelve a la transacción. Cada intento comienza con una transacción nueva y vuelve a leer los datos, porque los del intento anterior pudieron haber cambiado.

Solo se repiten de forma automática los errores temporales. Repetir un pago que supera el máximo daría el mismo resultado y ocuparía recursos.

El resultado de un cobro se anota en los registros cuando la transacción ya terminó. Así el registro refleja lo que realmente quedó guardado.

Los mensajes al usuario omiten los detalles internos, y los registros técnicos excluyen nombres, documentos y contraseñas.

### Cuando la respuesta se pierde

Puede suceder que la base de datos confirme el pago y la conexión falle antes de avisar al cajero. Esa falla ocurre después de la transacción y ningún mecanismo de la base de datos puede resolverla por sí solo. El identificador único de la operación completa la protección, ya que el reintento recupera el resultado original.

## Diseño de la base de datos

### Reglas dentro de la base de datos

La aplicación valida cada operación y la base de datos vuelve a comprobar las reglas esenciales. Esta segunda barrera protege la información ante un error del programa o un acceso directo.

- Las restricciones de unicidad garantizan un préstamo por solicitud, un reverso por pago y un registro por identificador de operación.
- Las restricciones de validación exigen montos positivos y estados congruentes con lo pagado.
- Las llaves foráneas impiden que existan cuotas sin préstamo o pagos sin cajero, y se definieron sin borrado en cascada para proteger el historial financiero.
- Los importes utilizan un tipo decimal exacto, con dos posiciones decimales.

### Índices

Los índices se definieron según las consultas más frecuentes, como las solicitudes de un cliente, el buzón de cada responsable y los pagos de un préstamo.

También se usaron índices únicos filtrados, que aplican la regla a una parte de la tabla. Con ellos el documento es único entre los clientes activos y permite registrar de nuevo a alguien que fue dado de baja. De igual forma, cada número de cuota es único dentro del calendario vigente.

Los índices participan además en la concurrencia. Al ubicar un registro por su índice, SQL Server bloquea solo ese registro y evita recorrer y bloquear filas ajenas.

### Historial de cuotas

Un abono modifica las cuotas futuras. Las anteriores se cierran y se crean otras con un número de versión nuevo, de modo que se conserva cada calendario que tuvo el préstamo. Al revertir el abono se restablecen las cuotas anteriores como una versión más.

### Permisos de la base de datos

La aplicación se conecta con una cuenta que puede consultar y agregar pagos, y carece de permiso para modificarlos o borrarlos. Los cambios de estructura utilizan otra cuenta. Un error en el programa o un ataque a la aplicación tendría un alcance limitado sobre el historial de cobros.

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
