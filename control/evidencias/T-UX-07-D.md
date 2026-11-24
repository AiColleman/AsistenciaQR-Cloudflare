# Evidencia — T-UX-07-D · Importación y revisión por fila

**Estado:** DONE. [Revisión 01](../../design/ST-07/revision-01.md) aprobada explícitamente por el propietario el 2026-11-23 («me gusta integralo»). `T-UX-06-I` quedó cerrada (`DONE` en `7faafe1`).

## Alcance revisado

Propuesta de escritorio lista para producción en `public/design/st-07/` (`index.html`, `styles.css`, `prototype.js`) alineada a [DEC-19](../../docs/adr/ADR-16.md), [ST-07.md](../../prompts/stitch/ST-07.md) y [plantillas_importacion.md](../../contracts/plantillas_importacion.md):
- Flujo en tres pasos (Archivo y año → Mapeo de columnas → Revisión por fila y confirmación) más resultado confirmado por servidor y columna lateral de resumen y reglas del padrón.
- Marco institucional aprobado de cinco secciones, sin nombres de ejemplo ni controles visibles de demostración.
- Estados críticos accesibles por parámetro de URL (`formato-invalido`, `mapeo`, `validando`, `revision`, `conflicto-preview`, `reintento`, `detenido`, `confirmado`, `ano-cerrado`, `sin-conexion`, `sesion-vencida`, `sin-permiso`).

## Verificación de diseño

- Revisión estructural de HTML/CSS/JS, accesibilidad semántica, contraste, ausencia de datos de ejemplo y correspondencia con RF-STU-04, RF-STU-05 y DEC-19.
- Pruebas de código / frontend: no aplicables y omitidas por instrucción explícita del propietario (2026-11-23).
- Sin apertura automática de navegador, sin commit de diseño y sin conexión a backend hasta aprobación explícita.

## Próxima acción

Diseño cerrado (`DONE`) por aprobación explícita («me gusta integralo»). Sigue en orden estricto de dependencias: `T-STU-04`, `T-STU-05` y `T-UX-07-I`.
