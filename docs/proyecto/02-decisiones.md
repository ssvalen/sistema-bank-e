# Arquitectura y decisiones

## Arquitectura

Usé arquitectura hexagonal (Ports and Adapters) dentro de un monolito modular. Lo que más me interesaba proteger eran los cálculos del préstamo. Si mañana cambia la base de datos, la interfaz o el proveedor de identidad, la fórmula de una cuota tiene que seguir igual.

El backend está dividido en los módulos de clientes, solicitudes, préstamos, pagos y seguridad. Los de negocio se dividen en API, aplicación, dominio y persistencia. La API recibe la petición, la capa de aplicación ejecuta el caso de uso y maneja la transacción, el dominio tiene las reglas y persistencia habla con SQL Server.

Un módulo no toca las tablas de otro, le pide las cosas por medio de una interfaz. Al aprobar una solicitud, por ejemplo, el módulo de solicitudes llama al puerto que abre préstamos y no sabe cómo se generan las cuotas. Keycloak también está detrás de un puerto, así que solo el módulo de seguridad sabe que existe.

La amortización, los saldos y el reparto de los pagos son Java puro, sin Spring ni JPA. En clientes y solicitudes no fui tan estricto y usé las mismas entidades JPA como dominio. Esos módulos casi solo guardan y consultan datos, y tener dos clases por cada entidad más el mapeo entre ellas era trabajo extra sin beneficio.

No usé microservicios porque aprobar una solicitud y crear el préstamo tiene que pasar completo o no pasar. En una sola base de datos eso es una transacción normal. Con servicios separados habría que coordinarla entre varios, y el tamaño del proyecto no lo justifica.

## Patrones de diseño

El acceso a datos usa Repository. Ahí están las consultas y también los bloqueos de cada entidad, para no tenerlos regados por los servicios.

Para la amortización, el cálculo de saldos y el reparto de pagos usé Strategy. Por ahora hay una implementación de cada uno, y la de amortización es el sistema francés. Si se necesita otro método, se agrega una clase que cumpla la misma interfaz.

La API trabaja con DTO y nunca devuelve las entidades, así puedo cambiar una tabla sin romper el frontend. Las cuotas y los resultados de los cálculos son Value Objects inmutables. Todo se conecta con Dependency Injection por constructor.

Los reversos siguen la idea de Compensating Transaction. El pago original no se toca, se agrega un registro que lo anula y quedan los dos en el historial. Para los reintentos de cobros usé Idempotency Key, y para la concurrencia Optimistic Locking y Pessimistic Locking según el caso.

La excepción a la separación entre módulos es el buzón de solicitudes. Muestra datos de varios módulos, con filtros, orden y paginación, y armar eso en memoria no tenía sentido. Lo resolví con una consulta directa a las tablas.

## Tecnologías adicionales

El enunciado pedía Java, Spring Boot, JPA, SQL Server, React y Docker Compose. Lo que sigue lo agregué yo.

### Keycloak y PostgreSQL

Keycloak maneja el login, las contraseñas, los puestos y el bloqueo por intentos fallidos. No quise programar eso por mi cuenta porque es fácil dejar un hueco de seguridad y ya existe una herramienta probada que lo hace. Además usa OpenID Connect, que Spring Security soporta de fábrica. La desventaja es que hay un servicio más que levantar, y si se cae el personal no puede entrar.

El PostgreSQL es solo de Keycloak. Lo dejé aparte para no mezclar las credenciales con los datos de los préstamos.

### Nginx

Sirve el frontend y pasa las peticiones a la API, que no queda expuesta. Ahí mismo configuré las cabeceras de seguridad, el tamaño máximo de las peticiones y el límite de peticiones por IP, que es más estricto en el portal por ser público.

### Flyway

Cada cambio de la base de datos es un script de T-SQL numerado, y Flyway los aplica en orden. Hibernate solo revisa que las tablas coincidan con las entidades. No lo dejé crear ni modificar el esquema porque quería escribir yo los índices, las restricciones y los permisos.

### React con MUI

Casi todas las pantallas son formularios, tablas, diálogos y avisos. MUI ya trae todo eso para React, con textos en español y soporte para teclado y lectores de pantalla, así que me ahorró construirlo.

Los colores, la tipografía y los espacios están en un tema. Si cambio el azul principal, cambia en toda la aplicación, incluido el portal, que usa el mismo tema con algunos ajustes.

Lo malo de MUI es que pesa. También genera estilos en línea, y por eso tuve que permitirlos en la política de seguridad de contenido.

### TypeScript

Lo elegí sobre JavaScript porque aquí se muestran saldos y cuotas, y no quería enterarme de un campo mal escrito cuando el cajero ya tuviera la pantalla abierta. Con TypeScript eso no compila.

Tipé las respuestas de la API y los estados, y activé el modo estricto. Si cambio un campo del préstamo en los tipos, el compilador me marca todas las pantallas donde se usa. El modo estricto también me obliga a manejar el caso en que el dato no ha cargado. Los componentes de MUI vienen tipados, por lo que una propiedad equivocada también da error.

Los tipos no existen en tiempo de ejecución, así que el backend valida todo de nuevo.

### Otras librerías del frontend

TanStack Query hace las peticiones y vuelve a pedir los datos después de cada operación. Así el cajero ve el saldo nuevo al terminar un cobro. React Hook Form lo usé para los formularios y sus errores, y React Router para que cada pantalla tenga su URL.

El proyecto se compila con Vite. El portal se carga por separado, de modo que un solicitante no descarga las pantallas internas. Para las dependencias usé pnpm con versiones fijas.

### OpenAPI

Definí la API en OpenAPI antes de programarla. Con eso el frontend y el backend partieron del mismo contrato, y queda documentada para quien necesite integrarse.

## Reglas de negocio

Los montos se calculan siempre en el backend. Cuando el cajero ve la distribución de un pago antes de confirmarlo, esa vista previa viene del mismo código que lo registra.

Un pago normal acepta como máximo lo atrasado más la cuota actual. Si alguien quiere pagar de más, tiene que ser un abono a capital o una liquidación, porque no quise que el sistema decidiera por el cliente qué hacer con ese dinero. El abono baja el plazo y deja la cuota igual, que es como el cliente paga menos interés.

Los pagos no se editan ni se borran. Si hubo un error, el supervisor revierte el último. Si el error está más atrás, hay que revertir los que vinieron después, porque cada pago se calculó con el saldo que dejó el anterior.

La solicitud guarda la tasa y los límites que tenía el modelo ese día. Si después se cambia el modelo, las solicitudes que ya estaban en proceso no se mueven.

Las solicitudes del portal no se pueden aprobar hasta que alguien verifique la identidad y las vincule a un cliente. En un formulario público cualquiera puede poner el DPI de otra persona.

Una misma persona puede registrar y aprobar una solicitud. No lo bloqueé porque depende de cómo se organice cada oficina, pero queda guardado quién hizo cada cosa.
