# Arquitectura y decisiones

## Arquitectura

El sistema es un monolito modular con arquitectura hexagonal. Llegamos a esa combinación porque la parte más delicada del proyecto son las reglas financieras y queríamos que el cálculo de una cuota o de una liquidación no dependiera de la base de datos, de la interfaz ni del proveedor de identidad.

Hay cinco módulos, que son clientes, solicitudes, préstamos, pagos y seguridad. Los cuatro primeros tienen una capa de API que recibe y valida las peticiones, una de aplicación con los casos de uso y las transacciones, una de dominio con las reglas y una de persistencia que habla con SQL Server.

Entre módulos solo se usan contratos. Cuando se aprueba una solicitud, el módulo de solicitudes pide abrir el préstamo a través de una interfaz y es el módulo de préstamos quien genera las cuotas. Pagos trabaja igual, bloquea y actualiza el préstamo sin conocer sus tablas. Con la identidad seguimos la misma idea, de modo que cambiar Keycloak por otro proveedor afectaría al módulo de seguridad y dejaría los demás como están.

Los cálculos de amortización, saldos, pagos, abonos y liquidaciones están escritos en Java puro, sin Spring ni JPA. En clientes y solicitudes fuimos menos estrictos y las entidades de dominio son también entidades JPA. Son módulos donde casi todo es registrar y consultar, y separar ambos modelos habría duplicado clases sin una ganancia clara.

Preferimos un solo despliegue frente a microservicios porque aprobar una solicitud y crear su préstamo deben ocurrir juntos. Dentro de una misma base de datos eso se resuelve con una transacción local. Si más adelante conviene separar un módulo, los contratos ya marcan por dónde cortar.

## Mantenibilidad y patrones

Para mantener bajo el acoplamiento, cada módulo publica sus contratos y deja el resto como interno. Las dependencias se inyectan por constructor y la API tiene sus propios DTO, así que un cambio en una tabla no llega automáticamente a la interfaz. Los resultados de los cálculos son objetos inmutables, y tanto la fecha del negocio como la traducción de errores están centralizadas.

El acceso a datos sigue el patrón repositorio, que además reúne los bloqueos de cada entidad. La amortización, los saldos y la distribución de pagos se definieron como estrategias. Hoy cada una tiene una sola implementación, con el sistema francés en el caso de la amortización, y agregar otro método consistiría en implementar el mismo contrato. El reverso de un pago se modeló como una transacción compensatoria, por lo que el movimiento original se conserva y la corrección queda como un registro aparte.

El buzón de solicitudes se sale de esta regla. Necesita ordenar y paginar datos de varios módulos a la vez, y hacerlo en memoria habría sido costoso, así que consulta las tablas directamente en una sola lectura.

## Tecnologías que se agregaron

La base solicitada incluía Java, Spring Boot, JPA, SQL Server, React y Docker Compose. Sobre ella se sumaron las herramientas que se explican a continuación.

### Keycloak y PostgreSQL

Los usuarios, las contraseñas, los puestos y el bloqueo por intentos fallidos quedaron en Keycloak. Programar todo eso habría tomado tiempo y habría dejado en nuestras manos una parte muy sensible de la seguridad. Keycloak ya lo resuelve con OpenID Connect y Spring Security se integra con él sin dificultad. El costo es un servicio más que mantener y del que depende el acceso del personal.

PostgreSQL está ahí únicamente para Keycloak. Le dimos su propia base para que las credenciales no convivan con la información financiera.

### Nginx

Sirve la interfaz y reenvía las peticiones a la API, que no se expone de forma directa. También concentra las cabeceras de seguridad, el tamaño máximo de las peticiones y los límites por dirección IP, algo especialmente útil para el portal público.

### Flyway

Los cambios de la base de datos se escriben como scripts de T-SQL numerados y Flyway los aplica en orden al iniciar. Hibernate solo valida que las tablas coincidan con las entidades. Preferimos ese control a permitir que el ORM modificara el esquema por su cuenta.

### React con MUI

La aplicación es sobre todo formularios, tablas, diálogos y avisos. MUI ya ofrece esos componentes para React, con manejo de foco, uso con teclado y textos en español, por lo que el esfuerzo se pudo concentrar en los flujos del préstamo.

El aspecto se controla desde un tema central donde están los colores, la tipografía y los espacios. El portal público parte de ese mismo tema y ajusta lo que necesita, y así ambas partes se ven como un solo producto. Hacer los componentes desde cero habría dado más libertad visual, pero también más código que mantener. MUI tiene su precio en el tamaño de la descarga y en que obliga a permitir estilos en línea en la política de seguridad de contenido.

### TypeScript

En una pantalla que muestra saldos y cuotas, un campo mal escrito o un valor nulo que nadie consideró puede terminar en una cifra equivocada. Con JavaScript ese error aparece cuando alguien ya está usando la pantalla. Con TypeScript aparece al compilar.

Las respuestas de la API están tipadas y los estados se limitan a sus valores válidos. Si cambia la definición de un préstamo, el compilador señala las pantallas que hay que corregir. Trabajamos en modo estricto, que obliga a tratar los datos que todavía no han cargado. MUI publica sus propios tipos, así que la misma revisión alcanza a los componentes visuales. Como los tipos desaparecen en ejecución, la API vuelve a validar todo lo que recibe.

### Resto de la interfaz

TanStack Query se encarga de los datos del servidor y los refresca después de cada operación, lo que evita que el cajero vea un saldo anterior. React Hook Form maneja los formularios y permite mostrar cada error en su campo. React Router da una dirección propia a cada pantalla.

Vite compila la aplicación y la divide, de forma que quien entra al portal no descarga el sistema interno. Las bibliotecas se instalan con pnpm, con versiones fijas para que todas las instalaciones sean iguales.

### OpenAPI

El contrato de la API se escribió antes que el código. Sirvió para que la interfaz y el servidor avanzaran sobre un mismo acuerdo y queda como referencia para una integración futura.

## Decisiones del negocio

Todos los importes se calculan en el servidor. La vista previa de un pago requiere una consulta adicional, pero garantiza que el cajero vea exactamente lo que se va a cobrar.

Un pago normal cubre lo atrasado y la cuota actual. Decidimos rechazar cualquier excedente porque aplicarlo a cuotas futuras sin que el cliente lo pida puede generar reclamos. Quien quiera adelantar dinero tiene el abono a capital, que mantiene la cuota y acorta el plazo porque así se paga menos interés, o la liquidación total.

Los pagos no se editan ni se borran. Cuando hay un error, el supervisor revierte el último pago vigente y, si el problema está en uno anterior, los revierte en orden hasta llegar a él.

Cada solicitud tiene un solo responsable y guarda la tasa y los límites que tenía el modelo cuando se registró. Si el modelo cambia, a esa persona se le respeta lo ofrecido.

En el portal cualquiera puede escribir los datos de otra persona. Por eso una solicitud pública se aprueba únicamente después de que un empleado verifica la identidad y la vincula con un cliente.

El sistema permite que una misma persona registre y apruebe una solicitud. La separación de esas funciones se dejó al control interno, y siempre queda registrado quién hizo cada paso.
