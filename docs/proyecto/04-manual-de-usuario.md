# Manual de usuario

Sistema de gestión de préstamos

Este manual explica, paso a paso, cómo usar el sistema en el trabajo diario. Cada persona puede ir directamente a la parte de su puesto.

- [1. Para qué sirve el sistema](#1-para-qué-sirve-el-sistema)
- [2. Primeros pasos](#2-primeros-pasos)
- [3. Oficial de créditos](#3-oficial-de-créditos)
- [4. Cajero](#4-cajero)
- [5. Supervisor](#5-supervisor)
- [6. Solicitante](#6-solicitante)
- [7. Mensajes y problemas frecuentes](#7-mensajes-y-problemas-frecuentes)
- [8. Glosario](#8-glosario)

Los textos en **negrita** aparecen igual en la pantalla. Las personas y los importes de las imágenes son ficticios.

## 1. Para qué sirve el sistema

El sistema lleva el control de un préstamo desde que se solicita hasta que se termina de pagar: datos del cliente, solicitud, aprobación o rechazo, calendario de cuotas y pagos en efectivo.

Una solicitud puede llegar de dos maneras: la registra un oficial o la envía la propia persona desde el portal público. En los dos casos la revisa y la decide una persona de la entidad.

| Tarea | Oficial de créditos | Cajero | Supervisor |
|---|:---:|:---:|:---:|
| Consultar clientes, préstamos y recibos | Sí | Sí | Sí |
| Registrar y editar clientes | Sí | No | Sí |
| Registrar solicitudes y verificar solicitantes | Sí | No | Sí |
| Aprobar o rechazar una solicitud que tiene asignada | Sí | No | Sí |
| Registrar pagos y abonos, y liquidar préstamos | No | Sí | No |
| Asignar y reasignar solicitudes | No | No | Sí |
| Administrar los modelos de préstamo | No | No | Sí |
| Revertir un pago | No | No | Sí |
| Eliminar un cliente | No | No | Sí |

Una persona puede tener más de un puesto asignado. El administrador crea los usuarios y asigna los puestos.

El solicitante no necesita usuario: solo puede enviar una solicitud y consultar su estado con un código.

El sistema no envía correos ni mensajes, y no calcula mora ni recargos por atraso. Los pagos se registran únicamente en efectivo.

## 2. Primeros pasos

### 2.1 Entrar al sistema

Hágalo al comenzar su jornada o cuando su sesión haya terminado. El administrador le entrega la dirección del sistema, su usuario y su primera contraseña.

1. Abra en el navegador la dirección que le entregó el administrador.
2. En **Acceda a su cuenta**, escriba su **Usuario o correo** y su **Contraseña**.
3. Presione **Iniciar sesión**.
4. Si el sistema le pide crear una contraseña nueva, siga las reglas de la sección siguiente.

![Pantalla para iniciar sesión, con el usuario y la contraseña](manual/00-acceso.png)

**Resultado:** se abre la pantalla **Clientes**. Su nombre y su puesto aparecen abajo, en el menú de la izquierda.

Después de varios intentos fallidos, la cuenta se bloquea por unos minutos. Durante el bloqueo aparece **Usuario o contraseña incorrectos.** aunque los datos sean correctos. Espere hasta 15 minutos antes de probar de nuevo. Si olvidó la contraseña, pida ayuda al administrador.

### 2.2 Cambiar la contraseña

Hágalo si cree que otra persona conoce su contraseña o cuando su entidad lo solicite.

1. En la parte inferior del menú, presione **Cambiar contraseña**.
2. Si se le pide, escriba su contraseña actual y presione **Iniciar sesión**.
3. Escriba la **Contraseña nueva** y repítala en **Confirme la contraseña**.
4. Presione **Enviar**. Para dejar todo como estaba, presione **Cancelar**.

**Resultado:** vuelve al sistema y aparece **Su contraseña se cambió.**

La contraseña debe tener al menos 12 caracteres, no ser igual a su usuario, no ser una de las más comunes y ser distinta de la actual.

### 2.3 Cerrar sesión

Hágalo siempre que deje su equipo.

1. En la parte inferior del menú, presione **Cerrar sesión**.

**Resultado:** vuelve la pantalla para iniciar sesión.

La sesión también termina sola después de unos 30 minutos sin usar el sistema y, en todo caso, después de unas 10 horas. Lo que no haya guardado se pierde.

### 2.4 Conocer la pantalla

![Pantalla de clientes, con el menú a la izquierda, el buscador y el listado](manual/01-clientes.png)

| Parte | Para qué sirve |
|---|---|
| Menú de la izquierda | Abre **Clientes**, **Solicitudes** y **Modelos de préstamo**. Solo muestra lo que corresponde a su puesto |
| Número junto a **Solicitudes** | Para el oficial, las que tiene asignadas. Para el supervisor, las que nadie ha tomado |
| **Buscar cliente** | Está arriba, a la derecha. Escriba al menos dos letras del nombre o números del documento y elija a la persona. También puede presionar las teclas Ctrl y K |
| Ruta de la parte superior | Indica dónde está. Presione un nombre para volver |
| Títulos de las tablas | Los que tienen flechas ordenan la tabla |
| **Vista compacta** | Reduce la altura de las filas |

En **Clientes**, el buscador está sobre el listado: **Buscar por nombre o identificación**.

En un teléfono, el menú se abre con el botón de tres líneas de la esquina superior izquierda.

## 3. Oficial de créditos

Un supervisor también puede realizar las tareas de esta parte.

### 3.1 Registrar un cliente

Hágalo cuando una persona solicita un préstamo por primera vez. Antes, búsquela para confirmar que no esté registrada.

1. En **Clientes**, presione **Nuevo cliente**.
2. En **Identificación**, complete **Nombre**, **Apellido**, **Tipo de documento**, **Número de identificación** y **Fecha de nacimiento**. El **NIT (opcional)** puede quedar vacío.
3. En **Contacto**, complete **Teléfono**, **Correo electrónico** y **Dirección**.
4. Presione **Registrar cliente**.

**Resultado:** aparece **Cliente registrado.** y se abre su ficha.

| Dato | Cómo escribirlo |
|---|---|
| DPI | 13 dígitos, sin espacios |
| Pasaporte | De 6 a 20 letras o números |
| Fecha de nacimiento | Día, mes y año. La persona debe ser mayor de 18 años |
| Teléfono | De 8 a 15 dígitos, sin espacios ni guiones. Puede iniciar con + |
| Correo electrónico | Sin tildes ni ñ |

### 3.2 Editar un cliente

Hágalo cuando cambian los datos de la persona o hay que corregir un error.

1. Busque al cliente y abra su ficha.
2. Presione **Editar**.
3. Corrija los datos y presione **Guardar cambios**.

**Resultado:** aparece **Cambios guardados.**

Si otra persona modificó al mismo cliente mientras usted escribía, sus cambios no se guardan. Presione **Cargar datos actuales** y luego **Descartar y cargar** para ver los datos vigentes, y haga la corrección de nuevo.

### 3.3 Crear una solicitud

Hágalo cuando un cliente registrado pide un préstamo en la entidad.

1. Abra la ficha del cliente y presione la pestaña **Solicitudes**.
2. Presione **Nueva solicitud**.
3. Elija el **Modelo de préstamo**. Cada uno muestra su tasa anual y sus límites de monto y plazo.
4. Complete **Monto solicitado**, **Plazo en meses**, **Ingreso mensual**, **Ocupación** y **Destino del crédito**. Puede agregar **Observaciones (opcional)**.
5. Presione **Registrar solicitud**.

![Formulario de una solicitud nueva con el modelo elegido](manual/02-nueva-solicitud.png)

**Resultado:** aparece **Solicitud registrada.** La solicitud queda **En proceso** y **Sin asignar**.

Un cliente puede tener hasta cinco solicitudes en proceso. Una solicitud registrada no se puede editar: si tiene un error, tómela, rechácela indicando el motivo y registre otra.

### 3.4 Tomar y revisar una solicitud

Hágalo para empezar a trabajar una solicitud. Solo quien la tiene asignada puede aprobarla o rechazarla.

1. En el menú, presione **Solicitudes**.
2. Use **Todas**, **Sin asignar** o **Asignadas a mí** para reducir la lista. También puede elegir un **Modelo**.
3. Si desea verla antes de decidir, presione **Revisar**.
4. Para encargarse de ella, presione **Tomar**. Si ya la tiene abierta, el botón se llama **Tomar solicitud**.

![Solicitudes en proceso, con las asignadas al oficial y las que nadie ha tomado](manual/03-buzon.png)

**Resultado:** aparece un aviso de que la solicitud quedó asignada a usted y se abre su detalle.

El oficial ve sus solicitudes y las que nadie ha tomado. Si toma una por error, pida al supervisor que la reasigne.

La marca **Sin verificar** indica que la solicitud llegó por el portal y todavía no se ha comprobado quién la envió.

### 3.5 Verificar a un solicitante del portal

Hágalo con cada solicitud marcada **Sin verificar**. No se puede aprobar hasta completar este paso, pero sí se puede rechazar.

1. Tome la solicitud.
2. Compruebe la identidad de la persona con su documento.
3. Revise la sección **Verificar identidad**. El sistema busca un cliente con el mismo documento y continúa según el caso:

| Lo que ve | Qué hacer |
|---|---|
| Un cliente con el mismo documento | Compare las columnas **Declaró** y **Cliente registrado**. Si es la misma persona, presione **Vincular a este cliente** |
| Ningún cliente con ese documento y la persona es nueva | Presione **Registrar cliente**. Revise los datos, que ya vienen escritos, corrija lo necesario y presione **Registrar cliente**. Después presione **Vincular a este cliente** |
| La persona ya es cliente con otro documento | Presione **Buscar otro cliente**, escriba el nombre o la identificación, elija a la persona, presione **Continuar** y luego **Vincular a este cliente** |

4. En la ventana de confirmación, marque **Comprobé la identidad de la persona** y presione **Vincular cliente**.

![Comparación entre los datos declarados en el portal y los del cliente registrado](manual/04-verificar.png)

**Resultado:** aparece **Solicitud vinculada. Ya se puede aprobar.** y la marca cambia a **Verificada**.

> **Importante:** la vinculación no se puede cambiar. Que el documento coincida es solo una sugerencia; no sustituye la comprobación de identidad.

Vincular no modifica al cliente. Si el teléfono o la dirección cambiaron, edite después su ficha.

### 3.6 Aprobar una solicitud

Hágalo cuando la evaluación es favorable y la solicitud está asignada a usted.

1. Abra la solicitud y presione **Aprobar**.
2. Revise el **Monto aprobado** y el **Plazo aprobado en meses**. El monto puede ser menor que el solicitado, nunca mayor.
3. Si lo desea, escriba un **Comentario (opcional)**.
4. Presione **Continuar** y compruebe los datos.
5. Presione **Aprobar solicitud**.

![Confirmación de una aprobación, con el monto, el plazo y la tasa](manual/05-confirmar-aprobacion.png)

**Resultado:** aparece **Solicitud aprobada. El préstamo quedó activo.** Presione **Ver préstamo** para consultar las cuotas.

> **Importante:** la decisión no se puede deshacer. El préstamo se crea en ese momento, con la fecha de hoy como fecha de desembolso.

Si el cliente tiene cuotas vencidas en otro préstamo, el sistema lo advierte antes de aprobar.

### 3.7 Rechazar una solicitud

Hágalo cuando la solicitud no procede y está asignada a usted.

1. Abra la solicitud y presione **Rechazar**.
2. Escriba el **Motivo del rechazo**, que es obligatorio.
3. Presione **Continuar**, revise el texto y presione **Rechazar solicitud**.

**Resultado:** aparece **Solicitud rechazada.** El motivo queda en el detalle de la solicitud.

> **Importante:** el rechazo tampoco se puede deshacer. Si la persona desea intentarlo otra vez, se registra una solicitud nueva. En el portal, el solicitante no ve el motivo.

## 4. Cajero

### 4.1 Buscar un préstamo

Hágalo cada vez que un cliente llega a pagar.

1. En **Clientes**, busque a la persona por nombre o número de documento.
2. Presione su nombre para abrir la ficha.
3. En la sección **Préstamos**, a la derecha, presione el préstamo activo. Para ver también los pagados, abra la pestaña **Préstamos**.

**Resultado:** se abre el préstamo con sus saldos, el calendario, los pagos y el cronograma. Confirme el nombre del cliente antes de cobrar.

### 4.2 Leer los saldos y el calendario

![Préstamo en atraso, con sus saldos, el calendario de cuotas y el historial de pagos](manual/06-prestamo.png)

| Dato | Qué significa |
|---|---|
| **Saldo pendiente** | Capital que falta por pagar. No incluye el interés de las cuotas futuras |
| **Importe vencido** | Lo que falta de las cuotas cuya fecha ya pasó |
| **Exigible hoy** | Lo vencido más la cuota que vence hoy, si la hay |
| **Máximo que se puede pagar** | Lo vencido más lo que falta de la cuota en curso |
| **Total programado por pagar** | Capital e interés de todas las cuotas pendientes |

La **cuota en curso** es la primera que vence hoy o más adelante. Las cuotas posteriores no se pueden pagar por adelantado.

En el **Calendario de cuotas**, cada cuadro es una cuota ubicada en su mes de vencimiento:

| Aspecto del cuadro | Significado |
|---|---|
| Fondo azul con una marca | Pagada |
| Borde rojo con un triángulo | Vencida |
| Celeste con un reloj | Cuota en curso |
| Franja azul en la parte inferior | Tiene un pago parcial |
| Blanco | Cuota siguiente |

Coloque el cursor sobre un cuadro para ver la fecha y el estado de la cuota. El detalle de capital e interés está al final de la página, en **Cronograma**.

### 4.3 Registrar un pago

Hágalo cuando el cliente paga en efectivo una cuota, una parte de ella o lo que tiene atrasado.

1. Abra el préstamo y presione **Registrar pago**.
2. Escriba el **Monto recibido**, o presione **Usar exigible hoy** o **Usar máximo**.
3. Presione **Previsualizar pago**.
4. Revise el **Saldo después del pago** y la **Distribución del pago**. Para corregir, presione **Cambiar monto**.
5. Cuente el efectivo y presione **Confirmar pago**.

![Confirmación de un pago, con su distribución y las cuotas que cubre](manual/07-confirmar-pago.png)

**Resultado:** aparece el recibo con el mensaje **El pago quedó registrado.**

El pago cubre primero la cuota más antigua. En cada cuota, cubre primero el interés y después el capital. Si el cliente entrega más del máximo, cobre hasta el máximo y devuelva la diferencia.

Si ya hay un pago del mismo monto en los últimos 15 minutos, el sistema lo advierte. Revise que no sea un cobro repetido. Solo si es otro pago, marque **Confirmo que este es otro pago**.

> **Importante:** un cajero no puede corregir un pago confirmado. Si hubo un error, avise al supervisor de inmediato.

### 4.4 Ver e imprimir un recibo

Hágalo para entregar un comprobante o consultar un pago anterior.

1. Después de cobrar, el recibo se abre solo. Para uno anterior, busque el pago en **Historial de pagos** y presione **Ver recibo**.
2. Presione **Imprimir recibo** y elija la impresora en la ventana del navegador.
3. Presione **Cerrar**.

![Recibo de un pago, con el monto, el cajero, la distribución y el saldo](manual/08-recibo.png)

**Resultado:** el recibo impreso incluye un espacio para la firma del cajero.

Si el pago fue revertido, el recibo muestra **Pago revertido** y ya no sirve como comprobante.

### 4.5 Abonar a capital

Hágalo cuando el cliente está al día y desea entregar dinero adicional para terminar antes su préstamo.

Un abono no paga ninguna cuota. Reduce el saldo y elimina cuotas del final, así que el cliente paga menos interés. La cuota mensual se mantiene y la próxima cuota se paga en su fecha.

El sistema lo permite solo si no hay cuotas vencidas, la cuota en curso está pagada y quedan cuotas después de ella. Si no se puede, el motivo aparece en lugar del botón.

1. En **Otras operaciones**, presione **Abonar a capital**.
2. Escriba el **Monto del abono**, que debe ser menor que el saldo pendiente.
3. Presione **Ver el efecto** y muestre al cliente la comparación entre **Antes** y **Después**.
4. Cuente el efectivo y presione **Confirmar abono**.

![Confirmación de un abono, con el préstamo antes y después, y las cuotas que desaparecen](manual/09-abono.png)

**Resultado:** aparece el recibo con el mensaje **El abono quedó registrado. El cronograma ya está actualizado.**

### 4.6 Liquidar un préstamo

Hágalo cuando el cliente desea pagar hoy todo lo que debe.

El importe incluye lo pendiente hasta la cuota en curso y el capital de las cuotas siguientes. El interés de esas cuotas siguientes ya no se cobra.

1. En **Otras operaciones**, presione **Liquidar préstamo**.
2. Informe al cliente el importe de **Efectivo por recibir**. El sistema lo calcula y no se puede cambiar.
3. Presione **Continuar**.
4. Cuente el efectivo y presione **Confirmar liquidación**.

![Importe para liquidar un préstamo e interés que ya no se cobra](manual/10-liquidar.png)

**Resultado:** aparece el recibo con el mensaje **La liquidación quedó registrada. El préstamo está pagado.**

El importe solo es válido para el día en que se consulta. Si aparece **El importe cambió y no se registró nada**, ajuste el efectivo con el cliente y presione **Continuar con el importe actual**.

Si no quedan cuotas después de la cuota en curso, no hace falta liquidar: registre un pago normal.

### 4.7 Si no sabe si el cobro quedó registrado

Puede ocurrir si se corta la conexión al confirmar. El sistema indica que no se sabe si el pago quedó registrado. Si cierra ese panel, el aviso permanece arriba en todas las pantallas.

![Aviso de un pago sin confirmar, con el botón para reintentarlo](manual/11-sin-confirmar.png)

1. No registre otro pago ni cierre la pestaña del navegador.
2. Cuando vuelva la conexión, presione **Reintentar pago**.
3. Si lo hizo desde el aviso, se abre una ventana: presione otra vez **Reintentar pago**.

**Resultado:** aparece el recibo. Si el primer intento sí había quedado registrado, el sistema muestra ese mismo recibo y no cobra dos veces.

En un abono o una liquidación, los botones son **Reintentar abono** y **Reintentar liquidación**.

Si su sesión terminó, vuelva a entrar en la misma pestaña: el aviso seguirá allí. Si cerró la pestaña o usa otro equipo, revise el **Historial de pagos** del préstamo antes de cobrar.

> **Importante:** use **Descartar intento** solo después de revisar el **Historial de pagos**. Descartar no anula un pago que ya quedó registrado, y volver a cobrar crea un pago nuevo.

## 5. Supervisor

El supervisor también puede registrar clientes y solicitudes, verificar solicitantes y decidir las solicitudes que tenga asignadas. Para ello, siga los pasos de la parte [Oficial de créditos](#3-oficial-de-créditos).

### 5.1 Asignar o reasignar una solicitud

Hágalo para repartir el trabajo o cuando la persona responsable no puede atenderla.

1. En el menú, presione **Solicitudes**.
2. Presione **Asignar** si nadie la tiene, o **Reasignar** si ya tiene responsable. Para ver antes el detalle, presione el número de la solicitud.
3. Elija a la persona en **Persona responsable** o **Nueva persona responsable**.
4. Escriba el **Motivo de la asignación** o el **Motivo de la reasignación**. Es obligatorio.
5. Presione **Asignar solicitud** o **Reasignar solicitud**.

![Reasignación de una solicitud, con la nueva persona responsable y el motivo](manual/12-reasignar.png)

**Resultado:** desde ese momento solo la nueva persona responsable puede aprobarla o rechazarla. El cambio y su motivo quedan en **Historial de asignaciones**.

Si una persona no aparece en la lista, pídale que entre al sistema al menos una vez. Si desea atender usted la solicitud y nadie la tiene, presione **Tomar**.

### 5.2 Administrar los modelos de préstamo

Un modelo define la tasa y los límites con los que se ofrecen los préstamos. Se administra en **Modelos de préstamo**.

![Listado de modelos de préstamo activos y desactivados](manual/13-modelos.png)

**Para crear un modelo:**

1. Presione **Nuevo modelo**.
2. Complete **Nombre**, **Tasa anual en porcentaje**, **Monto mínimo**, **Monto máximo**, **Plazo mínimo en meses** y **Plazo máximo en meses**. Una tasa de 12.5 % se escribe 12.5.
3. Presione **Crear modelo**.

**Resultado:** aparece **Modelo creado. Ya se puede usar en solicitudes nuevas.** También se ofrece en el portal.

Los límites permitidos son: tasa mayor que 0 y hasta 100 %, montos de Q1.00 a Q10,000,000.00 y plazos de 1 a 360 meses. No puede haber dos modelos con el mismo nombre.

**Para cambiar un modelo:**

1. Presione **Editar** en su fila.
2. Haga los cambios y presione **Guardar cambios**.

**Resultado:** los cambios se aplican solo a las solicitudes nuevas. Las ya registradas y los préstamos existentes conservan sus condiciones.

**Para dejar de ofrecer un modelo:**

1. Presione **Desactivar** en su fila.
2. Presione **Desactivar modelo**.

**Resultado:** el modelo ya no admite solicitudes nuevas. Las que están en proceso se pueden aprobar o rechazar. Para ofrecerlo otra vez, presione **Reactivar** y luego **Reactivar modelo**. Los modelos no se eliminan.

### 5.3 Revertir un pago

Hágalo cuando un pago, un abono o una liquidación se registró por error.

Solo se puede revertir el último pago vigente del préstamo. Para llegar a uno anterior, primero hay que revertir los posteriores, del más reciente al más antiguo.

1. Abra el préstamo y busque el pago en **Historial de pagos**.
2. Presione **Revertir**.
3. Revise **Qué cambia** y escriba el **Motivo del reverso**.
4. Presione **Continuar**.
5. Compruebe los datos y presione **Revertir pago**.

![Reverso de un pago, con los saldos y el motivo](manual/14-reverso.png)

**Resultado:** aparece un aviso con el saldo recuperado. El pago no se borra: queda en el historial como **Revertido**, y su recibo muestra quién lo revirtió, la fecha y el motivo.

Las cuotas vuelven a quedar como estaban antes del pago. Si era una liquidación, el préstamo vuelve a estar activo. Si era un abono, regresa el calendario anterior.

> **Importante:** un reverso no se puede deshacer. Si el cobro era correcto, un cajero debe registrar un pago nuevo.

### 5.4 Eliminar un cliente

Hágalo cuando un cliente se registró por error o ya no debe aparecer en el sistema.

1. Abra la ficha del cliente y presione **Eliminar**.
2. Lea lo que sucederá.
3. Presione **Eliminar cliente**.

**Resultado:** aparece **Cliente eliminado.** El efecto depende de su situación:

| Situación del cliente | Qué sucede |
|---|---|
| No tiene préstamos | Se borran de forma definitiva el cliente y sus solicitudes |
| Todos sus préstamos están pagados | El cliente y sus solicitudes dejan de mostrarse. Se conserva el historial financiero |
| Tiene un préstamo con saldo | No se puede eliminar |

> **Importante:** esta acción no se puede deshacer.

## 6. Solicitante

Esta parte es para la persona que pide un préstamo desde su casa o su teléfono. El personal puede usarla para orientarla. La entidad debe darle la dirección del portal.

### 6.1 Pedir un préstamo

Tenga a mano su DPI o pasaporte y un lugar donde anotar un código. Debe ser mayor de 18 años.

1. Abra el portal y presione **Solicitar préstamo**.
2. Elija una opción en **Tipo de préstamo y tasa anual**. Complete **Monto que solicita**, **Plazo en meses** y **¿Para qué usará el dinero?**. Presione **Continuar**.
3. En **Sus datos**, escriba su información como aparece en su documento y presione **Continuar**.
4. En **Contacto e ingresos**, complete los datos y presione **Revisar solicitud**.
5. Revise todo. Para corregir una parte, presione **Cambiar** junto a ella.
6. Presione **Enviar solicitud**.
7. Guarde el código: use **Copiar código**, **Imprimir** o anótelo.
8. Marque **Ya guardé mi código** y presione **Terminar**.

![Primer paso de la solicitud en el portal](manual/15-portal-solicitar.png)

**Resultado:** aparece **Recibimos su solicitud** con su código de seguimiento.

![Código de seguimiento que se muestra al enviar la solicitud](manual/16-portal-codigo.png)

> **Importante:** el código se muestra una sola vez, no se envía por correo ni por mensaje y no se puede recuperar. No lo comparta: quien lo tenga puede ver el estado de su solicitud.

No recargue ni cierre la página antes de terminar, porque se pierde lo escrito. Una solicitud enviada no se puede cambiar. Enviarla no significa que el préstamo esté aprobado: antes, la entidad debe comprobar su identidad.

### 6.2 Consultar una solicitud

Hágalo para saber en qué estado está su solicitud.

1. En el portal, presione **Consultar solicitud**.
2. Escriba su **Código de seguimiento**, con o sin espacios.
3. Presione **Consultar estado**.

**Resultado:** aparece uno de estos estados:

| Estado | Qué significa |
|---|---|
| **Su solicitud fue recibida** | Todavía no comienza la revisión |
| **Su solicitud está en revisión** | Una persona de la entidad la está revisando |
| **Su solicitud fue aprobada** | Comuníquese con la entidad para conocer los siguientes pasos |
| **Su solicitud no fue aprobada** | La revisión terminó. Los motivos no se muestran por este medio |

Si perdió el código, comuníquese con la entidad para preguntar por su solicitud. Mientras está en proceso, el personal puede ubicarla por el nombre en la lista de solicitudes, pero no puede ver ni recuperar el código.

## 7. Mensajes y problemas frecuentes

### Acceso

| Mensaje o situación | Qué hacer |
|---|---|
| **Usuario o contraseña incorrectos.** | Revise lo que escribió. Después de varios intentos, espere hasta 15 minutos. Si continúa, avise al administrador |
| **Su sesión terminó** | Presione **Iniciar sesión**. Volverá a la misma página |
| **Su usuario no tiene un rol asignado** | Pida al administrador que le asigne un puesto y vuelva a entrar |
| **Su rol no permite usar esta sección** | Esa tarea corresponde a otro puesto. Si la necesita, pida el acceso al administrador |
| **El servicio de inicio de sesión no responde** | Espere un momento y presione **Reintentar**. Si continúa, avise a soporte técnico |

### Clientes y solicitudes

| Mensaje o situación | Qué hacer |
|---|---|
| **Ya existe un cliente con ese documento** | Busque al cliente por el número y use su ficha |
| **Otro usuario modificó este registro. Sus cambios no se guardaron.** | Cargue los datos actuales con el botón del aviso y repita el cambio |
| El cliente ya tiene el máximo de solicitudes en proceso | Primero hay que aprobar o rechazar alguna |
| El botón **Aprobar** está desactivado | Falta [verificar al solicitante](#35-verificar-a-un-solicitante-del-portal) |
| No aparecen **Aprobar** ni **Rechazar** | La solicitud no está asignada a usted. Tómela si está libre, o pida al supervisor que la reasigne |
| Otra persona tomó la solicitud antes que usted | Le corresponde a esa persona. Elija otra |
| **No hay modelos de préstamo activos** | Pida al supervisor que cree o reactive un modelo |

### Pagos

| Mensaje o situación | Qué hacer |
|---|---|
| **El monto supera el máximo aceptado. Cobre el máximo o un monto menor.** | Presione **Usar máximo** o escriba un monto menor |
| **La cuota en curso ya está pagada. Las cuotas siguientes no se pueden adelantar.** | No hay pagos que recibir hoy. El cliente puede abonar a capital o liquidar, si el sistema lo permite |
| **Este préstamo ya tiene un pago reciente del mismo monto** | Revise el recibo indicado. Continúe solo si es otro pago |
| Hay un pago sin confirmar | Siga los pasos de [Si no sabe si el cobro quedó registrado](#47-si-no-sabe-si-el-cobro-quedó-registrado) |
| Hay un pago por verificar en un préstamo | Lo inició otra persona en esta misma pestaña. Presione **Ver préstamo** y revise el historial antes de cobrar |
| **No se puede revertir** | El pago ya fue revertido o hay otro posterior. Presione **Ver historial actualizado** |
| No aparece **Registrar pago** | Su puesto no permite cobrar, el préstamo está pagado, la cuota en curso ya se pagó o hay un cobro sin confirmar |

### Portal

| Mensaje o situación | Qué hacer |
|---|---|
| **No encontramos una solicitud con ese código. Revise que esté completo.** | Compare cada letra y número con el código guardado |
| **No sabemos si su solicitud llegó** | Sin cerrar ni recargar la página, presione **Enviar de nuevo**. No se crea otra solicitud. Guarde el último código que reciba, porque es el único que sirve |
| **Por ahora no recibimos solicitudes nuevas** | Intente más tarde |
| Hay demasiados intentos o consultas desde su conexión | Espere un momento y pruebe de nuevo. No recargue la página si está llenando la solicitud |

### En cualquier pantalla

| Mensaje o situación | Qué hacer |
|---|---|
| **No se pudo cargar la información** | Revise la conexión y presione **Reintentar** |
| Un campo aparece en rojo | Lea la indicación que está debajo del campo y corrija el dato |
| No se acepta un importe | Escríbalo como 1500.00, con dos decimales como máximo |

Si el problema continúa, avise a soporte técnico. Indique la hora, la pantalla y el texto completo del mensaje. Nunca comparta su contraseña.

## 8. Glosario

| Término | Significado |
|---|---|
| Abono a capital | Dinero adicional que reduce el saldo y acorta el préstamo. No paga una cuota |
| Capital | Dinero prestado, sin intereses |
| Cronograma | Lista de cuotas con sus fechas, importes y estado |
| Cuota | Pago mensual, formado por capital e interés |
| Cuota en curso | La primera cuota que vence hoy o más adelante |
| Desembolso | Entrega del dinero del préstamo. El sistema usa la fecha de aprobación |
| Interés condonado | Interés que deja de cobrarse al liquidar un préstamo |
| Liquidación | Pago total que termina el préstamo antes de tiempo |
| Modelo de préstamo | Tipo de préstamo, con su tasa y sus límites de monto y plazo |
| Pago parcial | Pago que cubre solo una parte de una cuota |
| Portal | Sitio público donde una persona envía y consulta su solicitud |
| Reverso | Anulación de un pago registrado por error. El pago queda en el historial |
| Tasa anual | Porcentaje de interés de un año |
| Vincular | Relacionar una solicitud del portal con un cliente registrado, después de comprobar su identidad |
