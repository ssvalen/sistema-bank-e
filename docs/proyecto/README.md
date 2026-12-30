# Documentación del proyecto

Sistema web de gestión de préstamos, versión 2.0.0, 30/12/2026.

| Documento | Contenido |
|---|---|
| [1. Análisis](01-analisis.md) | Problema, usuarios, alcance, reglas de negocio, ejemplo numérico y supuestos |
| [2. Decisiones](02-decisiones.md) | 37 decisiones, con su contexto, alternativas y consecuencias |
| [3. Evaluación técnica](03-evaluacion-tecnica.md) | 24 puntos evaluados: riesgo, solución, evidencia y límites. También, lo que falta antes de un uso real |

## Diagramas

Los archivos `.drawio` se abren y editan en draw.io. Las imágenes muestran cada página.

**Arquitectura** ([`arquitectura.drawio`](diagramas/arquitectura.drawio))

![Arquitectura general](diagramas/arquitectura-1-general.png)

![Interior de la API](diagramas/arquitectura-2-api.png)

**Entidad relación** ([`entidad-relacion.drawio`](diagramas/entidad-relacion.drawio))

![Vista general de tablas y relaciones](diagramas/entidad-relacion-1-general.png)

![Personal, clientes y solicitudes](diagramas/entidad-relacion-2-solicitudes.png)

![Préstamos y pagos](diagramas/entidad-relacion-3-prestamos.png)
