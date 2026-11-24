# ST-06 — Padrón de estudiantes · revisión 02

**Estado:** APROBADA (2026-11-23: «lo apruebo adelante lo que sigue»). Diseño aprobado en T-UX-06-D; integración pendiente de T-STU-03 (DEC-19) en T-UX-06-I. [Abrir propuesta](../../public/design/st-06/index.html?revision=02).

## Alcance

La pantalla consulta el padrón de asistencia que el colegio entrega por año. Presenta búsqueda por nombre o código, filtros de año, nivel, grado, sección y turno, y el inicio de **Importar padrón**. ST-07 se encarga de la carga, revisión y confirmación. La ficha ST-05 permite consultar identidad y desactivar al estudiante en el sistema de asistencia. La gestión académica corresponde al colegio según [DEC-19](../../docs/adr/ADR-16.md).

La composición reutiliza navegación, tipografía, campos y superficies de ST-05. La página inicial muestra el padrón vacío. **Importar padrón** abre un aviso en el prototipo. Los filtros y la búsqueda serán operativos al integrar el catálogo y la consulta. Los resultados de una carga se presentan en ST-07 después de la confirmación efectiva del servidor.

## Estados por URL

| Vista | Sufijo del prototipo |
|---|---|
| Padrón sin importar | `?revision=02` |
| Cargando | `?revision=02&estado=cargando` |
| Búsqueda sin coincidencias | `?revision=02&estado=sin-resultados` |
| Año cerrado de solo consulta | `?revision=02&estado=ano-cerrado` |
| Error de consulta | `?revision=02&estado=error` |
| Sin conexión | `?revision=02&estado=sin-conexion` |
| Sesión vencida | `?revision=02&estado=sesion-vencida` |
| Acceso restringido | `?revision=02&estado=sin-permiso` |

La propuesta está en `public/design/st-06/index.html`, `styles.css` y `prototype.js`. La validación visual y con teclado se realiza tras solicitud del propietario. El mapeo del archivo se define con una muestra sintética de los encabezados y el formato del colegio.
