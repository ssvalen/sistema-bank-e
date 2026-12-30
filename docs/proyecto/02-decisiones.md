# Arquitectura y decisiones

Este documento explica cómo se organizó el sistema, los patrones de diseño que se aplicaron y las tecnologías que se eligieron.

## Arquitectura hexagonal

### En qué consiste

La arquitectura hexagonal, también llamada de puertos y adaptadores, coloca las reglas del negocio en el centro de la aplicación. Todo lo que las rodea, como la base de datos, las pantallas o el servicio de usuarios, se conecta por medio de contratos.

Un puerto es el contrato que define qué necesita o qué ofrece el negocio. Un adaptador es la pieza que cumple ese contrato con una tecnología concreta. El centro conoce los puertos y desconoce los detalles de cada adaptador.

### Por qué se eligió

En un sistema de préstamos, lo más valioso y delicado son las reglas financieras. El cálculo de una cuota, el reparto de un pago o el importe de una liquidación deben dar el mismo resultado sin importar qué base de datos o qué pantalla se utilice.

Esas reglas también cambian por motivos distintos a los de la tecnología. Una nueva política de abonos es una decisión del negocio, mientras que actualizar la base de datos es una decisión técnica. Separarlas permite modificar una parte con un impacto reducido en la otra.

### Cómo se aplicó

La aplicación es un solo programa dividido en módulos de clientes, solicitudes, préstamos, pagos y seguridad. Cada módulo de negocio se organiza en cuatro partes.

| Parte | Responsabilidad | Papel en la arquitectura |
|---|---|---|
| Entrada | Recibe las peticiones y valida su formato | Adaptador de entrada |
| Aplicación | Coordina cada operación y delimita su transacción | Casos de uso |
| Dominio | Contiene las reglas y los cálculos | Centro del hexágono |
| Persistencia | Lee y guarda la información | Adaptador de salida |

Los módulos se comunican por medio de puertos. Cuando se aprueba una solicitud, el módulo de solicitudes pide abrir un préstamo a través de un contrato, y el módulo de préstamos decide cómo generar las cuotas. De igual forma, el módulo de pagos solicita bloquear y actualizar un préstamo sin conocer sus tablas.

La identidad sigue el mismo criterio. El negocio pregunta quién realiza la operación y un adaptador obtiene la respuesta de la sesión validada con Keycloak.

La arquitectura se aplicó con sentido práctico. Los cálculos de cuotas, saldos, pagos, abonos y liquidaciones son independientes de cualquier herramienta. En clientes y solicitudes, donde predominan el registro y la consulta, las entidades del negocio también describen cómo se guardan. Con ello se evitó mantener dos versiones casi idénticas de cada dato, a cambio de una dependencia conocida con la herramienta de persistencia.

### Beneficios para el proyecto

- Las reglas financieras están en un solo lugar y se pueden leer sin conocer la base de datos.
- Un cambio en las pantallas o en el servicio de usuarios deja intactos los cálculos.
- Una regla nueva, como otra forma de amortización, se incorpora cumpliendo el contrato existente.
- Cada módulo tiene límites claros, lo que facilita repartir el trabajo y ubicar un error.
- Si en el futuro un módulo necesita operar por separado, sus contratos ya indican por dónde dividirlo.

Mantener un solo programa aporta una ventaja adicional. Aprobar una solicitud y crear su préstamo ocurre en una única transacción de base de datos, una garantía más difícil de lograr entre servicios distribuidos.

## Bajo acoplamiento y mantenibilidad

El acoplamiento mide cuánto depende una parte del sistema de los detalles de otra. Se buscó reducirlo con las siguientes prácticas.

- Cada módulo publica un conjunto pequeño de contratos y mantiene oculto el resto.
- Las dependencias se reciben desde fuera, de modo que una pieza trabaja con el contrato y puede sustituirse por otra equivalente.
- Los datos que viajan entre la pantalla y la API tienen su propia estructura, separada de la que usan las tablas.
- Los objetos que representan cuotas, repartos y resultados de cálculo son inmutables, lo que evita cambios inesperados entre una operación y otra.
- La fecha actual proviene de un único reloj configurado con la hora de Guatemala.
- Los errores se traducen en un solo punto, con un formato común para toda la aplicación.

Una dependencia se mantiene por conveniencia. El listado de solicitudes en proceso consulta información de varios módulos en una sola lectura, porque necesita ordenar y paginar todos los datos juntos.

## Patrones de diseño aplicados

| Patrón | Uso en el sistema | Beneficio |
|---|---|---|
| Puertos y adaptadores | Comunicación entre módulos y con el servicio de identidad | Reduce el acoplamiento |
| Repositorio | Acceso a clientes, solicitudes, préstamos y pagos | Reúne las consultas y los bloqueos de cada entidad |
| Servicio de aplicación | Coordinación de cada operación del negocio | Da un inicio y un fin claros a cada transacción |
| Estrategia | Contratos para amortizar, calcular saldos y distribuir pagos, hoy con una implementación cada uno | Permite incorporar otro método de cálculo |
| Inyección de dependencias | Construcción de todas las piezas | Facilita la sustitución de componentes |
| Objeto de transferencia de datos | Información que entra y sale de la API | Protege la estructura interna |
| Objeto de valor | Cuotas, repartos y condiciones del préstamo | Evita modificaciones accidentales |
| Transacción compensatoria | Reverso de un pago mediante un registro nuevo | Conserva el historial completo |
| Clave de idempotencia | Cobros, reversos y envíos del portal | Permite reintentar con seguridad |
| Bloqueo optimista y pesimista | Ediciones y operaciones simultáneas | Mantiene la información consistente |

## Tecnologías adicionales

Java, Spring Boot, JPA, SQL Server, React y Docker Compose forman la base solicitada para el proyecto. Las siguientes tecnologías se agregaron para completar la solución.

### Identidad y seguridad

**Keycloak** administra los usuarios, las contraseñas, los puestos y el bloqueo por intentos fallidos. Se eligió por ser un producto de código abierto especializado, basado en los estándares OAuth 2.0 y OpenID Connect. Desarrollar estas funciones desde cero habría significado asumir un riesgo de seguridad en un terreno ya resuelto. Su costo es un servicio adicional que requiere mantenimiento.

**PostgreSQL** guarda exclusivamente la información de Keycloak. Al tener una base propia, las credenciales quedan separadas de los datos financieros y cada una se puede respaldar y actualizar por su cuenta.

**Spring Security** valida cada petición y aplica los permisos por puesto. Se integra de forma natural con Spring Boot y permite denegar por defecto todo acceso que carezca de una autorización expresa.

### Entrada a la aplicación

**Nginx** entrega las pantallas y dirige las peticiones hacia la API. Se eligió por su bajo consumo y porque reúne en un solo punto las cabeceras de seguridad, el tamaño máximo de las peticiones y el límite de envíos por dirección. Gracias a ello la API permanece fuera del alcance directo del navegador.

### Base de datos

**Flyway** controla los cambios en la estructura de la base de datos. Cada cambio es un script de T-SQL numerado que se aplica una sola vez y en orden. Así, todas las instalaciones tienen la misma estructura y se conoce la historia de cada modificación.

### Interfaz

**TypeScript** agrega tipos a JavaScript y descubre durante el desarrollo errores como confundir un texto con un importe.

**MUI** aporta componentes visuales consistentes, con soporte en español y buenas prácticas de accesibilidad. Permitió dedicar el esfuerzo a los flujos de trabajo.

**TanStack Query** administra la información que llega del servidor. Evita consultas repetidas y actualiza las pantallas después de cada operación, de modo que el saldo mostrado corresponde al último dato conocido.

**React Hook Form** gestiona los formularios y muestra cada error junto a su campo, con un rendimiento adecuado en formularios extensos.

**React Router** relaciona cada pantalla con una dirección, lo que permite volver atrás o abrir directamente un préstamo.

**Vite** compila la interfaz y la divide en partes que se descargan cuando se necesitan. El portal público se carga separado de la aplicación interna.

**pnpm** instala las bibliotecas de la interfaz con versiones exactas y ahorra espacio al compartirlas entre proyectos.

### Definición de la API

**OpenAPI** describe en un formato estándar las operaciones, los datos y los errores de la API. Sirvió como acuerdo entre la interfaz y el servidor, y facilita una futura integración con otros sistemas.

## Decisiones del negocio

| Decisión | Motivo | Consecuencia |
|---|---|---|
| Calcular los importes únicamente en el servidor | La pantalla y el cobro muestran siempre la misma cifra | Cada vista previa requiere una consulta |
| Limitar el pago a lo atrasado y la cuota actual | Se evita adelantar cuotas por error | Quien desee reducir su deuda utiliza un abono o la liquidación |
| Mantener la cuota y reducir el plazo al abonar | El cliente ahorra más interés | El importe mensual permanece igual |
| Corregir pagos mediante reversos | Se conserva el registro del error y de su corrección | Los pagos se revierten del más reciente al más antiguo |
| Asignar un responsable a cada solicitud | Se evita que dos personas trabajen el mismo caso | El supervisor interviene para reasignar |
| Guardar las condiciones en cada solicitud | Se respeta lo ofrecido al cliente | Los cambios de un modelo aplican a solicitudes nuevas |
| Verificar la identidad en las solicitudes del portal | Cualquier persona puede escribir datos ajenos en un formulario público | Se requiere una revisión manual |
| Permitir que una persona registre y apruebe | La separación de funciones se dejó al control interno de la organización | El control depende de cómo se asignen los puestos |
