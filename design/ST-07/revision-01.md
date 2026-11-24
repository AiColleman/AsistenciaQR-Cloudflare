# ST-07 — Importación y revisión por fila · revisión 01

**Estado:** APROBADA (2026-11-23: «me gusta integralo»). Diseño cerrado en `T-UX-07-D`; sigue adaptación backend (`T-STU-04`, `T-STU-05`) e integración (`T-UX-07-I`). [Abrir propuesta](../../public/design/st-07/index.html).

## Alcance

La pantalla resuelve el flujo completo de carga del padrón anual del colegio bajo [DEC-19](../../docs/adr/ADR-16.md), accesible desde el botón **Importar padrón** de ST-06:

1. **Paso 1 · Archivo y año:** selección de año lectivo abierto, vigencia opcional para cambios de sección (sin alterar asistencias pasadas) y carga segura de archivo CSV UTF-8 o Excel (`.xlsx`) sin macros ni fórmulas (hasta 10 MB y 5 000 filas).
2. **Paso 2 · Mapeo de columnas:** correspondencia explícita entre encabezados del archivo y campos del padrón (`student_code`, `given_names`, `family_names`, `level`, `grade`, `section`, más opcionales `document_number` y `shift`).
3. **Paso 3 · Revisión por fila y confirmación:** clasificación por pestañas (*Todas, Altas, Coincidencias, Diferencias, Rechazadas*), totales desplegables por sección resuelta, selección explícita parcial o completa y diálogo de confirmación antes de aplicar cambios.
4. **Resultado confirmado por servidor:** resumen de contadores (*Creados, Actualizados, Sin cambios, Omitidos, Rechazados*), descarga de informe y retorno al padrón.

Reutiliza el marco institucional aprobado de ST-05/ST-06, arranca limpia sin nombres de ejemplo ni controles de demostración visibles, y explica las garantías del padrón en la columna lateral.

## Estados por URL

| Vista | Sufijo del prototipo |
|---|---|
| Inicio limpio (Paso 1) | `index.html` |
| Archivo rechazado / formato o macros | `?estado=formato-invalido` |
| Paso 2 · Mapeo de columnas | `?estado=mapeo` |
| Validando filas | `?estado=validando` |
| Paso 3 · Revisión por fila | `?estado=revision` |
| Conflicto desde vista previa | `?estado=conflicto-preview` |
| Recuperación / reintento idempotente | `?estado=reintento` |
| Trabajo detenido | `?estado=detenido` |
| Resultado confirmado por servidor | `?estado=confirmado` |
| Año cerrado | `?estado=ano-cerrado` |
| Sin conexión | `?estado=sin-conexion` |
| Sesión vencida | `?estado=sesion-vencida` |
| Acceso restringido | `?estado=sin-permiso` |

Archivos del prototipo: `public/design/st-07/index.html`, `styles.css` y `prototype.js`. Sin pruebas ni conexión real en esta etapa por instrucción del propietario. El mapeo definitivo del colegio se ajustará cuando se reciba una muestra sintética de encabezados (DP-05).
