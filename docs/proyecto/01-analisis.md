# Análisis del proyecto

Sistema web de gestión de préstamos, versión 2.0.0, con las fases 1 y 2 terminadas. Este documento explica qué problema resuelve, qué hace y con qué reglas. Las razones de cada elección están en el [registro de decisiones](02-decisiones.md) y la valoración técnica, en la [evaluación técnica](03-evaluacion-tecnica.md). Los diagramas de arquitectura y de entidad relación están en [diagramas](diagramas/).

## 1. Problema y objetivo

El banco necesita registrar clientes, recibir y decidir solicitudes de préstamo, calcular las cuotas, cobrar en efectivo y saber en cada momento cuánto debe cada cliente. El objetivo es una aplicación web en español que cubra ese recorrido completo, con reglas de cálculo únicas y constancia de quién hizo cada operación.

El enunciado se tradujo en diez requisitos funcionales, RF-01 a RF-10, con su trazabilidad en la [especificación](../ESPECIFICACION.md). Las pruebas que cubren cada uno figuran en el [estado de la entrega](../entrega.md).

## 2. Actores y roles

| Actor | Qué hace en el sistema |
|---|---|
| Oficial de créditos (`OFFICER`) | Crea y edita clientes; registra, toma, verifica y decide solicitudes |
| Cajero (`CASHIER`) | Consulta clientes y préstamos; registra pagos, abonos a capital y liquidaciones |
| Supervisor (`SUPERVISOR`) | Hace lo mismo que el oficial. Además, elimina clientes, reasigna solicitudes, administra los modelos de préstamo y revierte pagos. No cobra |
| Solicitante | Persona sin cuenta que pide un préstamo en el portal público y consulta su avance con un código |
| Administrador de la plataforma | Gestiona usuarios y roles en Keycloak, el servicio de identidad, y administra la base de datos. No es un rol de la aplicación |

Una persona puede tener varios roles. Los permisos de cada operación se definen en un solo lugar, [`SecurityConfig`](../../backend/src/main/java/com/prestamos/security/SecurityConfig.java).

## 3. Alcance

| Fase | Incluido | Excluido en esa fase |
|---|---|---|
| 1 (`v1.0.0`) | Clientes; solicitudes registradas por el personal; aprobación y rechazo; préstamos con cronograma; pagos en efectivo; saldos; inicio de sesión y roles; controles de seguridad | Todo lo de la fase 2. Había un solo modelo de préstamo, sin pantalla para administrarlo |
| 2 (`v2.0.0`) | Buzón y asignación de solicitudes; modelos de préstamo administrables; reverso de pagos; liquidación anticipada; abonos a capital; portal público | Pantalla de inicio con resumen por rol, descartada al cerrar el alcance el 30/12/2026 |

Quedan fuera de todo el proyecto: microservicios, mensajería, integraciones externas, pagos que no sean en efectivo, tasas variables, cargos por mora y penalizaciones, garantías y gestión documental.

## 4. Reglas de negocio

Las reglas completas están en la [especificación](../ESPECIFICACION.md) y en las [reglas de la fase 2](../FASE2.md). Aquí se resumen las que determinan el comportamiento del sistema.

### 4.1 Clientes

- El documento es un DPI (Documento Personal de Identificación) de 13 dígitos o un pasaporte de 6 a 20 letras o números. No se repite entre clientes activos.
- La persona debe tener 18 años cumplidos según la fecha de Guatemala.
- La eliminación depende de sus préstamos. Sin préstamos, se borran el cliente y sus solicitudes. Con todos pagados, se oculta y se conserva el historial. Con saldo pendiente, se rechaza.

### 4.2 Solicitud y modelos de préstamo

- Cada solicitud usa un modelo activo, que fija la tasa anual y los límites de monto y plazo. El modelo inicial es "Préstamo personal", en quetzales, al 12 % anual, de Q1,000.00 a Q100,000.00 y de 6 a 60 meses.
- La solicitud copia la tasa, el monto mínimo y los límites de plazo del modelo. Un cambio posterior del modelo no la afecta, ni a los préstamos ya aprobados.
- Los modelos no se borran: se desactivan. Un modelo desactivado no admite solicitudes nuevas, pero las que están en proceso se pueden decidir.
- Un cliente tiene como máximo cinco solicitudes en proceso.

### 4.3 Asignación y aprobación

- Una solicitud está en proceso, aprobada o rechazada. Las dos últimas situaciones son definitivas.
- El oficial ve en el buzón las solicitudes sin responsable y las suyas. El supervisor ve todas.
- Solo decide quien tiene asignada la solicitud, sea oficial o supervisor. Solo el supervisor la reasigna, siempre con un motivo.
- El monto aprobado no supera el solicitado ni baja del mínimo, y el plazo respeta los límites guardados. La tasa no se edita. El rechazo exige un motivo.
- Aprobar crea el préstamo y su calendario de cuotas en una sola operación: o se guarda todo o no se guarda nada. El desembolso no es un paso aparte; su fecha es la del día de la aprobación.

### 4.4 Calendario de cuotas

- Se usa el método francés: la cuota mensual es constante, y en cada una baja la parte de interés y sube la de capital.
- El interés de cada mes se calcula sobre el capital que queda, con la tasa anual dividida entre 12. Los importes se redondean a centavos y la última cuota absorbe la diferencia.
- Cada vencimiento se cuenta desde la fecha de desembolso original. Un préstamo del día 31 vence el último día de los meses más cortos sin desplazar los siguientes.

### 4.5 Pagos

- La **cuota en curso** es la primera que vence hoy o después, aunque ya esté pagada.
- El **máximo aceptado** es lo vencido más lo pendiente de la cuota en curso. Un pago mayor se rechaza y no se adelantan cuotas posteriores.
- Se admiten pagos parciales. Se cubre primero la cuota más antigua y, dentro de ella, el interés antes que el capital.
- El **saldo pendiente** solo incluye capital. El total programado por pagar, que suma el interés, se muestra aparte.

### 4.6 Mora

Un préstamo está en atraso si tiene una cuota sin pagar con vencimiento anterior a hoy. Esa condición se calcula al consultar y no se guarda. **No genera cargos ni intereses de mora.** El importe vencido se suma al máximo que se puede cobrar.

### 4.7 Liquidación anticipada, abonos y reversos

| Operación | Quién | Regla |
|---|---|---|
| Liquidación | Cajero | Cobra lo vencido, lo pendiente de la cuota en curso y el capital de las posteriores. El interés de esas cuotas posteriores se condona. El importe lo calcula el servidor y no se puede cambiar. Solo se ofrece si queda capital en cuotas posteriores |
| Abono a capital | Cajero | Exige la cuota en curso pagada, sin atraso y con cuotas posteriores. El monto debe ser menor que el saldo. Mantiene la cuota mensual y acorta el plazo |
| Reverso | Supervisor | Anula solo el último pago vigente, con un motivo. No borra el pago: añade un registro que lo compensa y devuelve las cuotas a su situación anterior |

### 4.8 Portal del solicitante

- El solicitante envía sus datos sin crear una cuenta y recibe un código de seguimiento, que se muestra una sola vez.
- El portal nunca crea ni modifica clientes, ni informa de si una persona ya lo es.
- La solicitud llega al buzón sin responsable y sin verificar. Quien la tiene asignada comprueba la identidad y la vincula a un cliente activo. Sin esa verificación se puede rechazar, pero no aprobar.
- El código solo muestra una situación general: recibida, en revisión, aprobada o rechazada.
- Con 500 solicitudes en proceso sin verificar y sin responsable, un tope configurable, el portal deja de recibir envíos nuevos.

## 5. Ejemplo numérico

Préstamo de Q10,000.00 a 12 meses con tasa anual del 12 %, es decir, 1 % mensual. Los valores coinciden con las pruebas automatizadas indicadas al final del apartado.

| Cuota | Capital | Interés | Total | Capital restante |
|---|---:|---:|---:|---:|
| 1 | Q788.49 | Q100.00 | Q888.49 | Q9,211.51 |
| 2 | Q796.37 | Q92.12 | Q888.49 | Q8,415.14 |
| 3 a 11 | Sube cada mes | Baja cada mes | Q888.49 cada una | Q879.67 tras la 11 |
| 12 | Q879.67 | Q8.80 | Q888.47 | Q0.00 |
| **Total** | **Q10,000.00** | **Q661.86** | **Q10,661.86** | |

| Situación, siempre a partir del préstamo sin pagos | Resultado |
|---|---|
| El cliente paga Q500.00 el día del desembolso | Q100.00 van al interés y Q400.00 al capital. El saldo queda en Q9,600.00 |
| El cliente paga completa la cuota 1 e intenta pagar más antes de que venza | El segundo pago se rechaza, porque ya no queda nada por cobrar en la cuota en curso |
| El cliente liquida el día del desembolso | Paga Q10,100.00: Q888.49 de la cuota 1 y Q9,211.51 de capital. Se condonan Q561.86 de interés |
| El cliente liquida un día después de vencer la cuota 1, sin haberla pagado | Paga Q10,192.12: las cuotas 1 y 2 completas y Q8,415.14 de capital. Se condonan Q469.74 |

Para el abono, las pruebas usan otro préstamo: Q8,000.00 con el mismo plazo y tasa, y cuota de Q710.79. Tras pagar la cuota 1, el saldo es de Q7,369.21. Un abono de Q2,369.21 lo deja en Q5,000.00. Las 11 cuotas restantes pasan a ser 8: siete de Q710.79 y una última de Q235.70. El interés pendiente baja de Q449.48 a Q211.23.

Pruebas de referencia: [`FrenchAmortizationCalculatorTest`](../../backend/src/test/java/com/prestamos/loans/domain/FrenchAmortizationCalculatorTest.java), [`OldestFirstPaymentDistributorTest`](../../backend/src/test/java/com/prestamos/payments/domain/OldestFirstPaymentDistributorTest.java), [`SettlementCalculatorTest`](../../backend/src/test/java/com/prestamos/payments/domain/SettlementCalculatorTest.java) y [`PrepaymentCalculatorTest`](../../backend/src/test/java/com/prestamos/payments/domain/PrepaymentCalculatorTest.java).

## 6. Requisitos no funcionales

| Tema | Requisito | Cómo se atiende |
|---|---|---|
| Exactitud | Los importes cuadran al centavo | Aritmética decimal exacta y comprobación de que cuotas y abonos suman el capital aprobado |
| Consistencia | Ninguna operación queda a medias ni se cobra dos veces | Transacciones, bloqueos y una clave única por cobro |
| Seguridad | Controles basados en tres referencias de OWASP (Open Worldwide Application Security Project), entre ellas ASVS 5.0.0 nivel 1, su lista de verificación | [Controles](../SEGURIDAD_OWASP.md), [lista ASVS](../seguridad/asvs.md) y [riesgos aceptados](../seguridad/riesgos-aceptados.md). Hay requisitos sin cumplir o sin verificar, indicados allí |
| Privacidad en registros | Sin datos personales, tokens ni secretos | Los eventos guardan usuario, recurso y resultado |
| Trazabilidad | Se sabe quién creó, decidió, cobró, revirtió o dio de baja | Columnas de autor y fecha, historial de asignaciones y eventos. El borrado físico solo deja constancia en los registros |
| Uso | Interfaz en español, adaptable y con errores junto a cada campo | Textos y formatos de Guatemala; pruebas de recorrido en navegador |
| Instalación | Arranque local con un solo comando | Docker Compose, descrito en el [README](../../README.md) |

Las fuentes no fijan objetivos numéricos de rendimiento, disponibilidad ni número de usuarios. Tampoco definen una política de copias de seguridad. Habría que acordarlos antes de un uso real.

## 7. Supuestos y restricciones

**Supuestos**

- El préstamo queda activo al aprobarse, sin un paso de desembolso.
- El orden de aplicación de los pagos es una regla de este proyecto, no una norma general de la banca.
- No se exige que quien aprueba sea distinto de quien registró. Es un riesgo conocido, RA-01 en los [riesgos aceptados](../seguridad/riesgos-aceptados.md).
- Todo el personal autorizado puede consultar a todos los clientes.

**Restricciones**

- El enunciado fija Java, Spring Boot, JPA, T-SQL y React, además de Docker Compose.
- La configuración entregada es **solo para uso local**: usa HTTP y Keycloak en modo de desarrollo. Fuera de un equipo local hacen falta HTTPS y certificados válidos.
- Antes de publicar el portal en Internet hay que protegerlo contra envíos automáticos y comprobar que los límites distinguen la dirección real de cada visitante.
- El portal no muestra un aviso de privacidad. Antes de usarlo con clientes reales hay que consultar con el área legal.
- Siguen pendientes de comprobar la construcción de las imágenes, la integración continua en GitHub y el análisis de dependencias del backend, según el [estado de la entrega](../entrega.md).

## 8. Cómo se trabajó

1. **Definición.** Primero se fijaron la especificación, los [contratos entre módulos](../CONTRATOS.md) y el [contrato de la API](../openapi.yaml), la interfaz de programación que usa la pantalla para hablar con el servidor.
2. **Fase 1.** Se construyeron la base de datos, los cálculos financieros y la identidad; después, los módulos de negocio y la interfaz. Se cerró el 29/12/2026.
3. **Fase 2.** La persona responsable del proyecto aprobó sus reglas el 29/12/2026 y su publicación el 30/12/2026.
4. **Revisión.** Cada fase tuvo una revisión de seguridad documentada en los [hallazgos](../seguridad/hallazgos.md), con su corrección o la decisión tomada. La de la fase 2 se hizo por lectura y con pruebas automatizadas.

Se siguió Gitflow, un modelo de ramas: `main` contiene las versiones publicadas, `develop` integra el trabajo y cada cambio se desarrolla en una rama `feature/`. Las dos fases están en `main` con las etiquetas `v1.0.0` y `v2.0.0`. Los resultados de las pruebas de cierre están en el [estado de la entrega](../entrega.md).
