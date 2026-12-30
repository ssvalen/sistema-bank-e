# Evaluación técnica

## Transacciones

Cada caso de uso corre en una sola transacción. Cuando se aprueba una solicitud, por ejemplo, ahí van el cambio de estado, el préstamo y todas las cuotas. Si algo falla en la cuota 11, no queda nada guardado.

Los métodos internos que bloquean o modifican registros tienen propagación `MANDATORY`. Si alguien los llama sin una transacción abierta, Spring lanza un error. Lo puse así para que nadie los use sueltos por accidente y deje una operación a medias.

También cuidé que las transacciones fueran cortas. La sesión se valida contra Keycloak antes de abrir la transacción, porque no quería tener filas bloqueadas mientras se espera una respuesta por red.

## Concurrencia

Dejé el nivel de aislamiento que SQL Server trae por defecto, `READ COMMITTED`. Con ese nivel puedo leer un saldo y que otra transacción lo cambie antes de que yo escriba, así que en las operaciones donde eso importa bloqueo la fila primero. No subí todo a `SERIALIZABLE` porque habría generado esperas y deadlocks hasta en operaciones que no chocan entre sí.

### Pessimistic Locking

En un cobro, lo primero es bloquear la fila del préstamo con `UPDLOCK`. Este bloqueo deja que los demás sigan leyendo el préstamo, pero solo una transacción lo puede tener. Con un bloqueo compartido normal, dos cobros leerían la fila al mismo tiempo y luego se trabarían entre ellos al querer actualizarla.

El saldo se lee después de tener el bloqueo, nunca antes. Si dos cajeros mandan Q600.00 a la vez y el máximo es Q888.49, el primero entra y el segundo se queda esperando. Cuando le toca, lee que ya solo se pueden recibir Q288.49 y el pago se rechaza.

Estos son los bloqueos de cada operación, en el orden en que se piden.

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

Para editar un cliente o un modelo no sirve bloquear la fila, porque alguien puede dejar el formulario abierto media hora. Ahí usé una columna de versión. La pantalla la manda de vuelta al guardar y, si ya cambió, el backend responde 409 y pide recargar los datos. Las solicitudes también la tienen, para que nadie apruebe algo distinto a lo que está viendo.

### Bloqueo de la clave de idempotencia

Aquí el problema es que la primera vez que llega una clave no hay fila que bloquear. Dos envíos iguales pueden preguntar al mismo tiempo si existe, y a los dos les saldría que no.

En el portal lo resolví con `UPDLOCK` y `HOLDLOCK`. Con `HOLDLOCK`, SQL Server bloquea el rango del índice donde iría la clave, y el segundo envío espera aunque la fila todavía no exista.

En los cobros eso no alcanzaba, porque los pagos y los reversos están en tablas distintas y la clave no se puede repetir en ninguna. Usé `sp_getapplock`, que bloquea un nombre que yo defino y no depende de ninguna tabla. El bloqueo pertenece a la transacción y SQL Server lo suelta solo cuando esta termina. Además, cada tabla tiene su restricción única por si algo se escapa.

### Deadlocks

Para evitarlos, todas las operaciones piden los bloqueos en el mismo orden. Primero va la clave de idempotencia, luego el cliente y después la solicitud o el préstamo.

Aun así puede haber alguno, porque SQL Server también bloquea entradas de los índices y ese orden no lo controlo yo. Cuando devuelve el error 1205, la aplicación repite la transacción hasta cinco veces, con una pausa corta y aleatoria. Se repite completa, con una transacción nueva y leyendo todo otra vez, ya que los datos del primer intento pueden haber cambiado. Si ni así pasa, el usuario recibe un mensaje para que lo intente de nuevo.

### Timeouts

Un cobro espera la clave hasta 5 segundos. En el portal el límite es de 10 segundos por envío, contando los reintentos, para que un visitante no deje ocupada una conexión.

## Manejo de errores

Si un caso de uso lanza una excepción, se hace rollback de todo. Un manejador global la convierte en una respuesta con código y mensaje en español, sin exponer detalles internos.

Solo reintento los deadlocks, porque son temporales. Un pago que pasa del máximo va a fallar igual la segunda vez, así que ese error va directo al usuario.

Las restricciones únicas también se traducen. Si dos personas registran el mismo DPI al mismo tiempo, la base de datos rechaza al segundo. El backend reconoce la restricción por su nombre y responde que ese documento ya está registrado, en vez de un error 500.

El caso más complicado es no saber si la operación se guardó. Puede pasar que SQL Server confirme el pago y la conexión se corte antes de que el cajero vea la respuesta. Ya no hay rollback posible, el pago existe. Por eso la pantalla deja reintentar con la misma clave y el backend devuelve el recibo original. En el portal, si se vence el tiempo, se responde 503 y se avisa que el envío quedó sin confirmar, y se puede repetir igual.

El log de cada cobro se escribe cuando la transacción ya terminó. Si se escribiera antes, podría haber un rollback y quedaría en el log un pago que no existe. En los logs tampoco van nombres ni documentos.

## Base de datos

Las reglas importantes también están en la base de datos y no solo en el código. No deja crear dos préstamos para una solicitud, dos reversos para un pago, montos negativos ni una cuota pagada que todavía tenga saldo. Las llaves foráneas no tienen borrado en cascada, porque un delete equivocado se llevaría el historial de pagos. Para el dinero usé `DECIMAL(19,2)`, que es exacto.

Los índices los puse según las consultas que más se usan, como las solicitudes de un cliente, el buzón por responsable y los pagos de un préstamo. También hay dos índices únicos filtrados. Uno evita repetir el documento entre clientes activos, pero permite registrar otra vez a alguien que se dio de baja. El otro evita números de cuota repetidos en el calendario vigente.

Cuando hay un abono, las cuotas que faltaban se cierran y se insertan las nuevas con otra versión. No las sobrescribo porque, si el abono se revierte, necesito recuperar las anteriores.

El usuario de base de datos que usa la aplicación puede insertar y leer pagos, pero no tiene permiso de `UPDATE` ni de `DELETE` sobre ellos. Las migraciones corren con otro usuario.

## Seguridad

En cada petición del personal se revisa que la sesión siga activa y que el puesto tenga permiso. Lo que no está permitido de forma explícita se rechaza. Si Keycloak no responde, nadie del personal puede operar, y lo preferí así antes que aceptar una sesión que no pude validar.

El portal responde lo mismo si la persona ya es cliente o si no lo es. De lo contrario, cualquiera podría probar números de DPI para saber quién tiene relación con la entidad. El código de seguimiento es aleatorio y en la base de datos solo guardo el hash.
