# Decisiones del proyecto

Este documento explica las decisiones más importantes que se tomaron al construir el sistema de préstamos: qué se necesitaba resolver, qué se eligió y qué implica esa elección.

## Decisiones sobre el dinero

### Calcular con exactitud de centavos

Las computadoras suelen trabajar los decimales de forma aproximada. En un préstamo, esas pequeñas diferencias se acumulan cuota tras cuota.

Se decidió usar un tipo de número exacto en todos los cálculos y redondear cada importe a centavos. La última cuota absorbe la diferencia que quede. Por eso puede variar unos centavos, pero la deuda siempre termina en cero.

### Hacer los cálculos en un solo lugar

Si la pantalla y el sistema central calcularan por separado, el cajero podría ver un importe y cobrar otro. Todos los cálculos se hacen en el sistema central y la pantalla solo los muestra. El cajero ve cómo se repartirá el pago antes de confirmarlo.

### Limitar lo que se puede cobrar

Un pago normal cubre como máximo lo atrasado y la cuota actual. Un importe mayor se rechaza, en lugar de repartirse en cuotas futuras sin que el cliente lo haya pedido. Quien quiera reducir su deuda tiene el abono a capital o la liquidación.

### Abonar a capital reduce el tiempo, no la cuota

Un abono puede servir para pagar menos cada mes o para terminar antes. Se eligió terminar antes: la cuota se mantiene y se reduce el número de pagos, con lo que baja más el interés total. A cambio, el cliente no puede elegir la otra modalidad.

### Perdonar el interés futuro al liquidar

Quien cancela su préstamo antes de tiempo no paga el interés de las cuotas que ya no llegarán. Sí paga completo el de la cuota actual, aunque falten días para su vencimiento. El importe lo calcula el sistema y el cajero no puede cambiarlo.

### Mostrar los atrasos sin cobrar recargos

El sistema señala los préstamos atrasados, pero no aplica mora. Si en el futuro se quiere cobrar, habrá que definir las reglas y ampliar el sistema.

### Corregir sin borrar

Un pago registrado no se edita ni se elimina. Si hubo un error, el supervisor lo revierte y queda un registro nuevo con el motivo. Solo se puede revertir el último pago vigente, así que para corregir uno antiguo hay que revertir antes los posteriores.

## Decisiones sobre el trabajo diario

### Un responsable por solicitud

Para evitar que dos personas trabajen la misma solicitud, cada una tiene un solo responsable, y solo esa persona puede decidirla. El supervisor puede reasignarla con un motivo, y se guarda el historial de cambios.

### Respetar las condiciones ofrecidas

La solicitud guarda una copia de la tasa y los límites vigentes el día en que se registró. Si después cambia el modelo de préstamo, esa persona conserva lo que se le ofreció.

### Conservar el historial de los clientes con préstamos

Borrar a un cliente que tuvo préstamos eliminaría parte de la historia financiera. Por eso solo se borran los clientes que nunca tuvieron uno. Los que ya pagaron todo se ocultan, y los que deben no se pueden eliminar.

### Permitir que la misma persona registre y apruebe

El sistema no exige que una persona registre la solicitud y otra la apruebe. Es un riesgo conocido, que se deja al control interno de la organización. Siempre queda registrado quién hizo cada paso. Se recomienda no dar a una misma persona el puesto de cajero junto con el de oficial o supervisor.

### Una interfaz sobria y en español

Se eligió un diseño empresarial en tonos azules, con un menú lateral. Todos los textos están en español, con fechas y montos en el formato de Guatemala. El rojo se reserva para atrasos, errores y acciones delicadas.

## Decisiones sobre el portal público

### Pedir un préstamo sin crear una cuenta

El solicitante llena un formulario y recibe un código para consultar el avance. El código es largo, aleatorio y se muestra una sola vez. Si se pierde, no se puede recuperar.

La consulta solo indica si la solicitud fue recibida, está en revisión, fue aprobada o fue rechazada. No muestra nombres ni montos, por si el código llega a otras manos.

### Verificar antes de aprobar

En un formulario abierto, cualquiera puede escribir datos de otra persona. Por eso lo que llega del portal no crea clientes ni modifica los existentes. Un empleado comprueba la identidad y hace el vínculo. Es un paso manual, pero evita aprobar préstamos con datos falsos.

El portal tampoco revela si una persona ya es cliente.

### Limitar los envíos

Hay un límite de envíos por dirección de internet y un tope de 500 solicitudes sin atender. Al alcanzarlo, el portal deja de recibir hasta que el personal atienda algunas. El trabajo interno no se interrumpe.

### No mostrar un aviso de privacidad

El portal no incluye un aviso sobre el uso de los datos personales. Antes de abrirlo a clientes reales se debe consultar con el área legal qué hay que informar.

## Decisiones técnicas

### Una sola aplicación, organizada por áreas

Se construyó una sola aplicación en lugar de varias pequeñas conectadas entre sí. Por dentro está dividida en clientes, solicitudes, préstamos, pagos y seguridad. Así, aprobar una solicitud y crear su préstamo es una sola operación: o se completa todo o no se guarda nada. A cambio, todas las áreas se actualizan juntas.

### Un servicio especializado para las cuentas

Las contraseñas y los permisos del personal los gestiona Keycloak, un producto de código abierto dedicado a eso. La aplicación nunca ve ni guarda contraseñas. A cambio, hay un servicio más que instalar y mantener.

### Comprobar la sesión en cada operación

Una alternativa era aceptar que un acceso siguiera funcionando unos minutos después de cerrar la sesión. No se aceptó. El sistema comprueba en cada operación que la sesión siga activa y qué permisos tiene la persona. Si el servicio de cuentas falla, el personal no puede trabajar hasta que se recupere.

### Reglas también en la base de datos

La base de datos repite las reglas más importantes, como no admitir dos préstamos para una misma solicitud. Además, la aplicación puede agregar pagos, pero no tiene permiso para modificarlos ni borrarlos. Así, un error del programa no puede alterar un pago registrado.

### Evitar los cobros dobles

Si se corta la conexión justo al cobrar, el cajero no sabe si el pago quedó registrado. Cada cobro lleva un identificador único: si se envía otra vez, el sistema lo reconoce y devuelve el mismo resultado sin cobrar de nuevo.

### Una instalación sencilla

Todo el sistema se instala en contenedores, paquetes que incluyen lo necesario para funcionar, y se inicia con una sola instrucción. La configuración actual es para uso local y demostración, no para operar con clientes reales.
