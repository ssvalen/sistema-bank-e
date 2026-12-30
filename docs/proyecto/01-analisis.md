# Análisis del proyecto

## Qué es el sistema

Es una aplicación web para administrar préstamos personales de principio a fin. Permite registrar clientes, recibir solicitudes de préstamo, aprobarlas o rechazarlas, calcular las cuotas, cobrarlas y saber en todo momento cuánto debe cada cliente.

Incluye además un portal público donde una persona puede pedir un préstamo desde su casa, sin crear una cuenta, y consultar después cómo va su solicitud.

## Qué problema resuelve

Otorgar un préstamo involucra a varias personas y muchos cálculos. Si la información está repartida, aparecen problemas conocidos: dos empleados atienden la misma solicitud, un pago se registra dos veces, el saldo no cuadra o nadie sabe quién autorizó una operación.

El análisis partió de cuatro necesidades:

- Tener en un solo lugar a los clientes, sus solicitudes, sus préstamos y sus pagos.
- Calcular siempre igual, sin diferencias de centavos.
- Permitir a cada empleado solo lo que corresponde a su puesto.
- Saber quién aprobó, cobró o corrigió cada operación.

## Quiénes lo usan

| Usuario | Qué puede hacer |
|---|---|
| Oficial de créditos | Registra clientes, atiende las solicitudes y las aprueba o rechaza |
| Cajero | Consulta clientes y préstamos, y registra los cobros |
| Supervisor | Hace lo mismo que el oficial. Además, reasigna solicitudes, administra los modelos de préstamo, corrige pagos y elimina clientes. No cobra |
| Solicitante | Pide un préstamo en el portal público y consulta el avance con un código, sin tener cuenta |

## El recorrido de un préstamo

1. **Solicitud.** La registra un oficial en la oficina o la envía el solicitante por el portal. Indica el monto, el plazo, el destino del dinero, los ingresos y la ocupación.
2. **Asignación.** La solicitud llega a un buzón compartido. Un oficial la toma y queda como responsable. El supervisor puede pasarla a otra persona, siempre con un motivo.
3. **Verificación.** Si llegó por el portal, el responsable comprueba la identidad del solicitante y la vincula con un cliente registrado. Sin este paso no se puede aprobar.
4. **Decisión.** El responsable la aprueba o la rechaza. El rechazo exige explicar el motivo.
5. **Préstamo.** Al aprobar, el sistema crea el préstamo y su calendario de cuotas de inmediato.
6. **Cobro.** El cajero registra los pagos en efectivo hasta que el saldo llega a cero.

## Reglas del negocio

### Clientes

Se identifican con DPI o pasaporte y deben tener 18 años cumplidos. No puede haber dos clientes activos con el mismo documento.

Un cliente que debe dinero no se puede eliminar. Si ya pagó todos sus préstamos, deja de aparecer, pero se conserva su historial. Si nunca tuvo un préstamo, se borra junto con sus solicitudes.

### Modelos de préstamo

Un modelo de préstamo define la tasa de interés anual y los montos y plazos permitidos. El modelo inicial, "Préstamo personal", tiene una tasa del 12 % anual, montos de Q1,000.00 a Q100,000.00 y plazos de 6 a 60 meses.

El supervisor puede crear otros modelos o cambiarlos. Un cambio solo afecta a las solicitudes nuevas: las ya registradas conservan las condiciones con las que se hicieron.

### Solicitudes

Un cliente puede tener hasta cinco solicitudes en proceso. El monto aprobado puede ser menor que el solicitado, pero nunca mayor. Una solicitud aprobada o rechazada ya no cambia.

### Cuotas

Todas las cuotas mensuales son iguales, salvo la última, que puede variar unos centavos. Al principio se paga más interés y menos capital; con el tiempo se invierte. Es el método conocido como cuota nivelada o sistema francés.

### Pagos

Se aceptan pagos parciales. El dinero cubre primero la cuota más antigua y, dentro de ella, primero el interés y después el capital.

El cajero puede cobrar como máximo lo atrasado más la cuota del periodo actual. Así nadie adelanta cuotas por error.

### Atrasos

Un préstamo está en atraso desde el día siguiente al vencimiento de una cuota sin pagar. El sistema lo muestra, pero no cobra recargos ni intereses por mora.

### Pagar antes de tiempo

El cliente tiene dos opciones:

- **Abonar a capital.** Paga una parte adicional de la deuda. Su cuota mensual se mantiene y el préstamo termina antes. Debe estar al día y tener pagada la cuota actual.
- **Liquidar el préstamo.** Paga todo lo que debe y se le perdona el interés de las cuotas futuras.

### Corrección de errores

Si un cobro se registró mal, el supervisor puede revertir el último pago e indicar el motivo. El pago original no se borra: quedan registrados tanto el error como su corrección.

## Un ejemplo con números

Una persona recibe Q10,000.00 a 12 meses, con una tasa del 12 % anual, es decir, 1 % al mes.

| Cuota | Capital | Interés | Total | Capital que falta |
|---|---:|---:|---:|---:|
| 1 | Q788.49 | Q100.00 | Q888.49 | Q9,211.51 |
| 2 | Q796.37 | Q92.12 | Q888.49 | Q8,415.14 |
| ... | | | Q888.49 | |
| 12 | Q879.67 | Q8.80 | Q888.47 | Q0.00 |
| **Total** | **Q10,000.00** | **Q661.86** | **Q10,661.86** | |

Con este mismo préstamo:

- **Si paga Q500.00 el primer día,** Q100.00 cubren el interés y Q400.00 reducen la deuda, que queda en Q9,600.00.
- **Si liquida el primer día,** paga Q10,100.00 y se ahorra Q561.86 de interés.
- **Si liquida un día después de vencer la primera cuota, sin haberla pagado,** paga Q10,192.12 y se ahorra Q469.74.

El abono funciona así, con otro préstamo de Q8,000.00 a 12 meses y la misma tasa. Después de pagar la primera cuota, la persona debe Q7,369.21 y abona Q2,369.21. La deuda baja a Q5,000.00, las cuotas pendientes pasan de 11 a 8 y el interés por pagar baja de Q449.48 a Q211.23.

## Qué no incluye

- Cobros con tarjeta, transferencia o cualquier medio distinto del efectivo.
- Recargos por mora.
- Garantías, fiadores o archivo de documentos.
- Envío de correos, mensajes o recordatorios.
- Conexión con otros sistemas.
- Tasas de interés variables u otras monedas además del quetzal.

## Cómo funciona por dentro

![Arquitectura del sistema](diagramas/arquitectura.png)

El diagrama se lee de izquierda a derecha. Tanto el solicitante como el personal usan un navegador, sin instalar nada. Estas son las piezas:

| Pieza | Función |
|---|---|
| Interfaz (React, servida por Nginx) | Muestra las pantallas. Nginx es la puerta de entrada: recibe las peticiones y frena las excesivas |
| API (Spring Boot) | Es el corazón del sistema. Aplica las reglas, hace los cálculos y decide si una operación se permite |
| Keycloak | Gestiona los usuarios, las contraseñas y los permisos del personal |
| SQL Server | Guarda la información del negocio |
| PostgreSQL | Guarda la información propia de Keycloak |

Las peticiones del portal son públicas y pasan directamente a las reglas de negocio. Las del personal pasan antes por una validación de la sesión y del puesto.

## Qué información guarda

![Tablas de la base de datos](diagramas/entidad-relacion.png)

Cada recuadro es una tabla y las líneas indican cómo se relacionan. Los nombres están en inglés, como es habitual en programación:

| Tabla | Qué guarda |
|---|---|
| `client` | Clientes |
| `loan_product` | Modelos de préstamo |
| `loan_application` | Solicitudes |
| `applicant` | Datos que escribió el solicitante en el portal |
| `application_assignment` | Historial de responsables de cada solicitud |
| `loan` | Préstamos aprobados |
| `installment` | Cuotas de cada préstamo |
| `payment` | Pagos, abonos y liquidaciones |
| `payment_allocation` | Cuánto de cada pago se aplicó a cada cuota |
| `payment_reversal` | Pagos revertidos y su motivo |
| `app_user` | Empleados que usan el sistema |

El recorrido principal es sencillo: un cliente tiene solicitudes, una solicitud aprobada da origen a un préstamo, el préstamo se divide en cuotas y los pagos se reparten entre ellas.
