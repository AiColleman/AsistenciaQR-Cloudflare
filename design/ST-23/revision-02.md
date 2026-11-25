# ST-23 · Supervisión y reportes · Revisión 02

`T-UX-23-D` · Administración · Fase 1 · 2026-11-25

Desde **Asistencia → Supervisión y reportes**, el administrador consulta el avance de ingreso o de las listas para una fecha. El colegio que usa ambos controles tiene las vistas **Puerta** y **Aula**. Si habilita uno solo, entra directamente a su vista.

[Abrir el tablero de Puerta](http://127.0.0.1:47838/design/st-23/index.html). En la maqueta, **Simular ingresos** registra llegadas sintéticas sucesivas para mostrar los cambios del tablero.

## Fecha, nivel y sección

La fecha aparece en el encabezado y se cambia desde el calendario. **Hoy** vuelve al día del ejemplo. El selector **Nivel** ofrece Primaria y Secundaria. Cada cambio repuebla **Sección**, conserva la selección si pertenece al nivel y consulta las filas correspondientes. El turno es informativo y sigue la configuración de la muestra. Primaria corresponde a Mañana y Secundaria a Tarde en este colegio.

## Puerta

- El panel muestra los estudiantes esperados, ingresos confirmados y estudiantes por ingresar. Las cifras corresponden al padrón de la fecha, nivel y sección elegidos.
- Los ingresos de ejemplo actualizan el total, la fila de la sección, la hora de su último ingreso y la lista de ingresos recientes. Primaria comienza con 96 de 103 ingresos y Secundaria con 69 de 86. Cada nivel usa una instantánea de su propio turno.
- **Ver pendientes** abre los estudiantes de esa sección y sus cifras. Una vez cerrado el turno, el conteo se llama **Sin ingreso registrado** y la jornada queda disponible para consulta.
- Un fallo en una sección suspende los totales de ingresos y pendientes de esa selección. Se conserva el número esperado, se muestran las filas con datos confirmados y se ofrece reintentar la consulta afectada.

## Aula y reportes

Aula muestra listas cerradas, en curso, sin iniciar y en revisión. Los casos que requieren atención abren la sesión, la corrección o la justificación correspondiente. Las correcciones conservan la comparación y la confirmación con motivo. La justificación se registra por separado del resultado de la lista.

La exportación simulada utiliza el control elegido, la fecha o el rango, el nivel y la sección. El diseño permite revisar el alcance antes de seleccionar CSV o PDF.

## Enlaces de revisión

| Vista | Enlace |
| --- | --- |
| Puerta de Primaria | [Abrir](http://127.0.0.1:47838/design/st-23/index.html) |
| Puerta de Secundaria | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?nivel=secundaria) |
| Aula | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?vista=aula) |
| Colegio con solo Puerta | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?modo=solo-puerta) |
| Colegio con solo Aula | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?modo=solo-aula) |
| Estudiantes por ingresar | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=pendientes-puerta) |
| Jornada anterior cerrada | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=anterior) |
| Incidencia de Puerta | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=incidencia) |
| Detalle de sesión de Aula | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=sesion) |
| Corrección | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=correccion) |
| Justificación | [Abrir](http://127.0.0.1:47838/design/st-23/index.html?estado=justificacion) |
| Exportación de Puerta o Aula | [Puerta](http://127.0.0.1:47838/design/st-23/index.html?estado=exportar) · [Aula](http://127.0.0.1:47838/design/st-23/index.html?vista=aula&estado=exportar) |
| Estados de consulta | [Cargando](http://127.0.0.1:47838/design/st-23/index.html?estado=cargando) · [Sin resultados](http://127.0.0.1:47838/design/st-23/index.html?estado=vacio) · [Error de Puerta](http://127.0.0.1:47838/design/st-23/index.html?estado=error-puerta) · [Acceso restringido](http://127.0.0.1:47838/design/st-23/index.html?estado=sin-permisos) |

Fuentes. [Control de ingreso](../../docs/05_control_de_ingreso.md), [supervisión y reportes](../../docs/07_supervision_y_portal_familiar.md) y [activación independiente de Puerta y Aula](../../docs/adr/ADR-17.md).

**Aprobación** · El propietario autorizó integrar la revisión 02 el 2026-11-25: «mas adelante lo mejoramos , implementalo o integralo».
