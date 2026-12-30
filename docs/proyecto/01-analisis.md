# Análisis del proyecto

## Descripción del sistema

El sistema es una aplicación web para administrar préstamos personales durante todo su ciclo de vida. Permite registrar clientes, recibir solicitudes, aprobarlas o rechazarlas, generar el calendario de cuotas, registrar los cobros y consultar el saldo de cada préstamo.

También ofrece un portal público en el que una persona solicita un préstamo sin crear una cuenta y consulta después el avance con un código de seguimiento.

## Problema que resuelve

En el otorgamiento de un préstamo participan varias personas y se realizan muchos cálculos. Cuando la información está repartida es fácil que dos empleados atiendan la misma solicitud, que un pago se registre dos veces o que el saldo deje de cuadrar.

A partir de esa situación se definieron cuatro objetivos.

- Reunir en un solo lugar los clientes, las solicitudes, los préstamos y los pagos.
- Aplicar siempre las mismas reglas de cálculo, con exactitud de centavos.
- Dar a cada empleado los permisos que corresponden a su puesto.
- Conservar constancia de quién aprobó, cobró o corrigió cada operación.

## Usuarios

| Usuario | Responsabilidad |
|---|---|
| Oficial de créditos | Registra clientes, atiende las solicitudes y las aprueba o rechaza |
| Cajero | Consulta clientes y préstamos, y registra los cobros |
| Supervisor | Realiza las tareas del oficial, reasigna solicitudes, administra los modelos de préstamo, revierte pagos y elimina clientes |
| Solicitante | Pide un préstamo en el portal público y consulta su avance |

## Recorrido de un préstamo

1. El oficial registra la solicitud en la oficina o el solicitante la envía por el portal, con el monto, el plazo, el destino del dinero, los ingresos y la ocupación.
2. La solicitud llega a un buzón compartido, donde un oficial la toma y queda como responsable. El supervisor puede reasignarla con un motivo.
3. Si la solicitud llegó por el portal, el responsable comprueba la identidad de la persona y la vincula con un cliente registrado.
4. El responsable aprueba o rechaza la solicitud. El rechazo exige un motivo.
5. Al aprobarla, el sistema crea el préstamo y su calendario de cuotas en ese mismo momento.
6. El cajero registra los pagos en efectivo hasta que el saldo llega a cero.

## Reglas del negocio

### Clientes

Se identifican con DPI o pasaporte y deben tener 18 años cumplidos. Cada documento pertenece a un solo cliente activo.

Al eliminar un cliente se protege su historial financiero. Quien nunca tuvo préstamos se borra junto con sus solicitudes, quien ya pagó todo deja de mostrarse y conserva su historial, y quien tiene saldo pendiente permanece en el sistema.

### Modelos de préstamo

Un modelo define la tasa de interés anual y los montos y plazos permitidos. El modelo inicial se llama "Préstamo personal", con una tasa del 12 % anual, montos de Q1,000.00 a Q100,000.00 y plazos de 6 a 60 meses.

El supervisor puede crear y modificar modelos. Las solicitudes ya registradas conservan las condiciones que tenían al crearse.

### Solicitudes

Cada cliente puede tener hasta cinco solicitudes en proceso. El monto aprobado puede ser igual o menor que el solicitado, y la decisión es definitiva.

### Cuotas y pagos

Se utiliza el sistema francés, en el que la cuota mensual se mantiene constante mientras la parte de interés disminuye y la de capital aumenta. La última cuota puede variar unos centavos por el redondeo.

Se aceptan pagos parciales. El dinero cubre primero la cuota más antigua y, dentro de ella, el interés antes que el capital. En cada cobro se puede recibir hasta la suma de lo atrasado y la cuota del periodo actual.

Un préstamo pasa a estar en atraso al día siguiente del vencimiento de una cuota sin pagar. El atraso es informativo y no genera recargos.

### Pagos anticipados

Con un abono a capital, el cliente reduce su deuda, mantiene la cuota mensual y termina de pagar antes. Para hacerlo debe estar al día y tener pagada la cuota actual.

Con la liquidación, el cliente paga todo lo que debe y se le condona el interés de las cuotas futuras.

### Correcciones

El supervisor puede revertir el último pago vigente con un motivo. El pago original y su corrección quedan registrados.

## Ejemplo de cálculo

Una persona recibe Q10,000.00 a 12 meses con una tasa del 12 % anual, equivalente al 1 % mensual.

| Cuota | Capital | Interés | Total | Saldo de capital |
|---|---:|---:|---:|---:|
| 1 | Q788.49 | Q100.00 | Q888.49 | Q9,211.51 |
| 2 | Q796.37 | Q92.12 | Q888.49 | Q8,415.14 |
| 3 a 11 | | | Q888.49 cada una | |
| 12 | Q879.67 | Q8.80 | Q888.47 | Q0.00 |
| **Total** | **Q10,000.00** | **Q661.86** | **Q10,661.86** | |

Si el cliente paga Q500.00 el primer día, Q100.00 cubren el interés y Q400.00 reducen el capital, con lo que su saldo baja a Q9,600.00. Si decide liquidar ese mismo día paga Q10,100.00 y ahorra Q561.86 de interés.

## Cómo se evita registrar dos veces una operación

### El problema

Un cajero confirma un pago y la conexión se interrumpe antes de recibir la respuesta. En ese momento desconoce si el pago se registró. Si lo repite puede cobrar dos veces, y si lo da por hecho puede dejar una deuda sin aplicar.

La solución consiste en que repetir una operación produzca el mismo resultado que haberla realizado una sola vez. Esta propiedad se conoce como idempotencia. Un ejemplo cotidiano es el botón de un ascensor, que atiende la misma llamada aunque se presione varias veces.

### Cómo se abordó

Cada intento de cobro recibe un identificador único antes de enviarse, parecido al número de una boleta. Ese número acompaña a la operación en todos sus reintentos y permite reconocerla.

Cuando llega una operación, el sistema busca su identificador y actúa según lo que encuentra.

| Situación | Respuesta del sistema |
|---|---|
| El identificador es nuevo | Registra la operación y entrega el recibo |
| El identificador ya existe con los mismos datos | Entrega el recibo original y mantiene el saldo como está |
| El identificador ya existe con otros datos | Rechaza la operación, porque se trata de un cobro distinto |
| Dos envíos iguales llegan al mismo tiempo | Atiende el primero, hace esperar al segundo y le entrega el mismo recibo |

Para distinguir si los datos son los mismos, junto al identificador se guarda una huella de la operación, calculada a partir de los datos que la definen, como el préstamo y el monto. Dos operaciones con los mismos datos siempre tienen la misma huella.

El identificador se guarda en la misma operación que el pago. Si el pago falla, ambos se descartan y el cajero puede intentarlo de nuevo con el mismo identificador.

La pantalla participa en esta protección. Cuando se pierde la respuesta avisa que el resultado está pendiente de confirmar, conserva el identificador aunque se recargue la página y ofrece reintentar. Al cerrar la pestaña el identificador se pierde, y en ese caso el cajero debe consultar el historial de pagos antes de volver a cobrar.

### Dónde se aplica

La misma idea protege los pagos, los abonos, las liquidaciones, los reversos y los envíos del portal público. En el portal, un envío repetido conserva la solicitud original y entrega un código de seguimiento nuevo que sustituye al anterior.

## Alcance

El sistema trabaja con pagos en efectivo, en quetzales y con tasa fija. Quedaron fuera del alcance los recargos por mora, las garantías, el archivo de documentos, el envío de correos o recordatorios y la conexión con otros sistemas.

## Componentes del sistema

![Arquitectura del sistema](diagramas/arquitectura.png)

El solicitante y el personal acceden desde un navegador. Nginx entrega las pantallas y dirige las peticiones hacia la API, que concentra las reglas del negocio y guarda la información en SQL Server.

Las peticiones del portal son públicas y llegan directamente a las reglas de negocio. Las del personal pasan antes por la validación de la sesión y del puesto en Keycloak, que guarda sus propios datos en PostgreSQL.

## Modelo de datos

![Tablas de la base de datos](diagramas/entidad-relacion.png)

Un cliente tiene solicitudes, una solicitud aprobada origina un préstamo, el préstamo se divide en cuotas y los pagos se distribuyen entre ellas. Los nombres del diagrama están en inglés, según la convención usada en el desarrollo.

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
