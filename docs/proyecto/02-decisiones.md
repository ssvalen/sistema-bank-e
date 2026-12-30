# Arquitectura y decisiones

Este documento explica cómo se organizó el sistema, los patrones de diseño que se aplicaron y las tecnologías que se eligieron.

## Arquitectura hexagonal

Se eligió una arquitectura hexagonal dentro de un monolito modular. El motivo principal fue aislar las reglas financieras, que deben dar el mismo resultado sin depender de la base de datos, la interfaz o el proveedor de identidad.

El sistema se divide en los módulos de clientes, solicitudes, préstamos, pagos y seguridad. Los de negocio comparten la misma estructura.

| Capa | Responsabilidad |
|---|---|
| API | Adaptador de entrada. Recibe y valida las peticiones |
| Aplicación | Casos de uso y límites de las transacciones |
| Dominio | Reglas y cálculos |
| Persistencia | Adaptador de salida hacia SQL Server |

Los módulos se comunican por medio de puertos. Solicitudes abre un préstamo a través de un contrato que implementa Préstamos, y Pagos bloquea y actualiza el préstamo sin acceder a sus tablas. La identidad de quien opera también llega por un puerto, cuyo adaptador lee la sesión validada con Keycloak.

Los cálculos de amortización, saldos, pagos, abonos y liquidaciones son Java puro, sin dependencias de Spring ni de JPA. En clientes y solicitudes se decidió que las entidades de dominio fueran también entidades JPA, para evitar modelos duplicados en módulos donde predominan el registro y la consulta.

Para este proyecto representa cuatro beneficios.

- Las reglas financieras se modifican sin tocar la persistencia ni la API.
- Un método de amortización distinto se incorpora con otra implementación del mismo contrato.
- El proveedor de identidad se puede reemplazar desde su adaptador.
- Los límites entre módulos permiten separar uno en el futuro.

Se mantuvo un solo despliegue para que aprobar una solicitud y crear su préstamo ocurran en una transacción local, sin coordinación distribuida.

## Bajo acoplamiento y mantenibilidad

- Cada módulo expone solo sus contratos y deja internas sus implementaciones.
- Las dependencias se inyectan por constructor.
- La API usa objetos de transferencia propios, separados de las entidades.
- Los resultados de los cálculos son objetos inmutables.
- La fecha proviene de un único reloj con la zona horaria de Guatemala.
- Las excepciones se traducen en un solo punto a un formato de error común.

El buzón de solicitudes es una excepción aceptada. Consulta tablas de varios módulos en una sola lectura para ordenar y paginar en la base de datos.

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

### MUI con React

React deja abierta la elección del sistema visual. Se eligió MUI porque la aplicación se compone sobre todo de formularios, tablas, diálogos y avisos, y la biblioteca ofrece esos componentes ya resueltos para React.

- Un tema central define colores, tipografía y espacios. El portal público lo reutiliza con sus propios ajustes.
- Los componentes incluyen manejo del foco, navegación con teclado y atributos ARIA.
- La localización en español cubre los textos internos y el selector de fechas.
- Sus tipos para TypeScript detectan propiedades incorrectas al compilar.

Desarrollar componentes propios habría dado mayor libertad visual con un costo superior de desarrollo y mantenimiento. A cambio, MUI aumenta el tamaño de la descarga y requiere permitir estilos en línea en la política de seguridad de contenido.

### TypeScript

Se eligió TypeScript para detectar al compilar errores que en JavaScript aparecerían durante el uso, algo importante en pantallas que muestran importes y estados de préstamos.

- Las respuestas de la API están tipadas. Al actualizar un tipo, el compilador señala las pantallas afectadas.
- Los estados y los puestos son uniones de valores literales, por lo que un valor inexistente impide compilar.
- El modo estricto obliga a tratar los datos nulos o pendientes de cargar.
- Los tipos documentan los contratos entre componentes y facilitan los cambios.

Los tipos desaparecen en ejecución, por lo que la API valida toda la información que recibe.

### Otras herramientas de la interfaz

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
