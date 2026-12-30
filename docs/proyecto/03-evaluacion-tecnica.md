# Evaluación técnica

Este documento presenta los aspectos técnicos que se evaluaron en el sistema de préstamos, los riesgos que se encontraron, cómo se resolvieron y qué queda pendiente.

## Resultado general

El sistema funciona completo en un ambiente local y pasó todas las pruebas ejecutadas. La revisión de seguridad no encontró fallas críticas ni altas; las dos de gravedad media se corrigieron.

**Todavía no está listo para operar con clientes reales.** Antes hacen falta una conexión cifrada, una protección contra envíos automáticos en el portal y una consulta con el área legal.

## Pruebas realizadas

| Qué se probó | Pruebas | Resultado |
|---|---:|---|
| Reglas y cálculos por separado | 1,774 | Todas correctas |
| Funcionamiento con la base de datos y permisos | 1,878 | Todas correctas |
| Pantallas | 292 | Todas correctas |
| Recorridos completos en Google Chrome, como los haría una persona | 26 | Todos correctos |

Muchas de estas pruebas repiten un mismo caso con datos distintos: montos, plazos, fechas y puestos.

## Aspectos evaluados

### Exactitud de los cálculos

**Riesgo.** Que las cuotas no sumen exactamente lo prestado o que quede un saldo de centavos.

**Solución.** Se usan números exactos y la última cuota absorbe la diferencia del redondeo.

**Comprobación.** Se probaron 294 combinaciones de monto, plazo y tasa. En todas, el capital de las cuotas sumó lo prestado y la deuda terminó en cero.

### Fechas de vencimiento

**Riesgo.** Marcar como atrasado a un cliente que está al día, por la diferencia horaria del servidor o por los meses cortos.

**Solución.** El sistema usa siempre la fecha de Guatemala. Un préstamo otorgado el día 31 vence el último día de los meses más cortos y vuelve al 31 en los demás.

**Comprobación.** Se probaron meses de 30 días, febrero en año bisiesto y el cambio de día a medianoche.

**Límite.** Los vencimientos no se mueven cuando caen en fin de semana o día festivo.

### Dos personas trabajando a la vez

**Riesgo.** Que dos empleados aprueben la misma solicitud o cobren el mismo préstamo al mismo tiempo.

**Solución.** La primera operación reserva la información. La segunda espera y, si ya no procede, recibe un aviso.

**Comprobación.** Se lanzaron aprobaciones, cobros y reversiones simultáneas. Nunca se creó más de un préstamo por solicitud ni se cobró más de lo permitido.

### Cobros repetidos

**Riesgo.** Cobrar dos veces cuando se pierde la conexión y el cajero vuelve a intentarlo.

**Solución.** Cada cobro tiene un identificador único que el sistema reconoce si llega de nuevo. La pantalla permite reintentar incluso después de recargar la página.

**Comprobación.** Seis envíos iguales y simultáneos registraron un solo pago.

**Límite.** Si el cajero cierra la pestaña antes de conocer el resultado, esa protección se pierde. Debe revisar el historial de pagos antes de volver a cobrar.

### Operaciones incompletas

**Riesgo.** Que una falla deje un préstamo sin cuotas o un pago aplicado a medias.

**Solución.** Cada operación se guarda completa o no se guarda.

**Comprobación.** Se provocaron fallas a mitad de una aprobación, un pago y una eliminación. En todos los casos la información quedó como estaba antes.

### Acceso y permisos

**Riesgo.** Que alguien entre sin autorización o haga algo que no corresponde a su puesto.

**Solución.** Las contraseñas exigen al menos 12 caracteres y no pueden ser de las más comunes. Varios intentos fallidos bloquean la cuenta temporalmente. Los permisos se comprueban en el sistema central, no solo ocultando botones, y todo lo que no está permitido de forma expresa se rechaza.

**Comprobación.** Se probaron las operaciones con cada puesto, también sin pasar por las pantallas.

**Límites.** No se exige un segundo factor de verificación, como un código en el teléfono. Una misma persona puede registrar y aprobar una solicitud. Todo el personal puede consultar a todos los clientes.

### Registro de las operaciones

**Riesgo.** No poder aclarar quién hizo una operación.

**Solución.** Se guarda quién registró, aprobó, cobró, revirtió o dio de baja. Los registros técnicos no incluyen nombres, documentos ni contraseñas.

**Límite.** Cuando se modifican los datos de un cliente, no queda constancia de quién lo hizo ni de los valores anteriores.

### Portal público

**Riesgo.** Es la única parte abierta a cualquier persona. Podría usarse para averiguar quién es cliente, enviar datos falsos o saturar el sistema.

**Solución.** La respuesta es la misma sea o no cliente la persona, ninguna solicitud se aprueba sin verificar la identidad y hay límites de envíos.

**Comprobación.** Se probaron envíos repetidos y simultáneos, y que una saturación no detenga el trabajo del personal.

**Límite.** Un programa automático podría llenar el tope de solicitudes en unas tres horas e impedir que otras personas envíen la suya. Es aceptable en una demostración, pero debe resolverse antes de publicarlo en internet.

### Datos personales

**Riesgo.** Conservar sin límite los datos de personas cuya solicitud fue rechazada.

**Solución.** Existe un procedimiento manual, ya probado, para que el administrador de la base de datos borre esas solicitudes.

**Límites.** No hay borrado automático ni un plazo definido de conservación. El portal tampoco informa del uso de los datos ni de cómo pedir su eliminación.

### Protección contra ataques

**Riesgo.** Que alguien introduzca código malicioso en un formulario o encuentre contraseñas dentro del programa.

**Solución.** El sistema valida todo lo que recibe y rechaza los campos que no espera. El navegador solo puede ejecutar código de la propia aplicación. Las contraseñas de los servicios se configuran aparte y no forman parte del programa.

**Comprobación.** Se enviaron textos maliciosos, valores extremos y caracteres ocultos. Una búsqueda automática de contraseñas y claves en el código terminó sin hallazgos.

También se revisaron los 70 controles básicos de una lista internacional de seguridad para aplicaciones web, publicada por la organización OWASP:

| Resultado | Controles |
|---|---:|
| Cumple | 46 |
| No cumple | 10 |
| No aplica | 11 |
| No se pudo verificar | 3 |

Entre los que no se cumplen están la falta de conexión cifrada y las cuentas de demostración. La mayor parte de esta lista se revisó antes de agregar las últimas funciones, entre ellas el portal; después se volvieron a revisar seis controles. Es una revisión propia, no una certificación.

### Facilidad de uso

**Riesgo.** Que un mensaje confuso lleve a una decisión equivocada, como repetir un cobro.

**Solución.** Los errores aparecen en español junto al campo que hay que corregir. Si no se sabe si un cobro quedó registrado, la pantalla lo dice claramente en lugar de darlo por fallido. También se probó el uso con teclado en la búsqueda, el calendario de cuotas y el portal.

**Límites.** Solo se probó en Google Chrome. No se hizo una evaluación formal de accesibilidad para personas con discapacidad.

### Rendimiento

**Riesgo.** Que el sistema se vuelva lento o falle con mucha información.

**Solución.** Los listados de clientes y solicitudes se muestran por páginas y las consultas grandes se dividen en partes. Durante la revisión se detectó y corrigió una falla que impedía consultar a un cliente con más de 2,100 solicitudes.

**Límite.** No se hicieron pruebas con muchos usuarios a la vez ni con un volumen de datos real.

### Operación diaria

**Riesgo.** Que una falla pase inadvertida o se pierda información.

**Solución.** El sistema informa si está funcionando y registra los errores y accesos rechazados.

**Límites.** No hay alertas automáticas. Tampoco se ha definido cómo se harán las copias de seguridad.

## Qué falta comprobar

- **Análisis automático de seguridad web.** Se hizo en una versión anterior, sin fallas, pero no se ha repetido en la versión actual.
- **Componentes de terceros.** Los de las pantallas se revisaron en una versión anterior, sin vulnerabilidades conocidas. Los del sistema central no tienen todavía un resultado.
- **Límites de envíos del portal.** Están configurados, pero falta medirlos en funcionamiento.
- **Instalación completa desde cero.** La red utilizada bloquea algunas descargas, por lo que debe comprobarse en otra red.
- **Revisión automática de cambios.** Está preparada, pero aún no se ha puesto en marcha.

## Condiciones para usarlo con clientes reales

**Indispensables:**

1. Habilitar una conexión cifrada (HTTPS) con certificados válidos.
2. Proteger el portal contra envíos automáticos.
3. Consultar con el área legal qué debe informar el portal sobre los datos personales, cuánto tiempo conservarlos y cómo eliminarlos.

**Recomendadas:**

1. Completar las comprobaciones pendientes.
2. Eliminar las cuentas de demostración.
3. Definir las copias de seguridad y las alertas.
4. Decidir si una misma persona puede registrar y aprobar una solicitud.
5. Medir el rendimiento con una cantidad realista de usuarios y datos.
