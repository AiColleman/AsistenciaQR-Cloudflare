# ST-23 · Supervisión y reportes · Revisión 01

`T-UX-23-D` · Fase 1, pantalla 5 de 6 · Rol `ADMIN` · 2026-11-25

La [revisión 02](revision-02.md) es la propuesta vigente. Los enlaces locales abren la maqueta actual.

Administración entra desde **Asistencia → Supervisión y reportes**. En una misma vista puede comprobar qué registró cada control, revisar los casos pendientes y preparar reportes. La propuesta reúne ST-21, ST-23, ST-24 y ST-25 conforme a DEC-20 y DEC-22.

[Abrir el prototipo local](http://127.0.0.1:47838/design/st-23/index.html). La revisión usa datos sintéticos y conserva el estilo de la interfaz aprobada. El selector **Vista de revisión** está al pie.

## Lectura de la jornada

La vista abre el 25 de noviembre en el conjunto de ejemplo. Los filtros de fecha, nivel, turno y sección se aplican a la tabla y a los casos abiertos. El filtro **Solo pendientes** conserva sesiones abiertas o sin iniciar, sesiones en revisión, incidencias y consultas con fallos. La hora del encabezado de la tabla corresponde a la última consulta de ejemplo.

**Requieren atención** abre cada caso desde su acción. El ejemplo incluye una sesión del día anterior que sigue abierta, una corrección sobre una lista cerrada y una justificación familiar. El panel lateral conserva el contexto de la tabla y sus filtros.

La matriz agrupa las secciones anuales por turno y nivel. Las columnas **Puerta** y **Aula** tienen estados propios. A 2.º A de Primaria le corresponden 27 ingresos y una sesión cerrada con 26 registros de 28. A 2.º B le corresponden 24 ingresos y 18 registros de 26 en una sesión abierta. 3.º A sigue sin iniciar. 2.º A de Secundaria muestra cero ingresos en una consulta exitosa.

Una consulta fallida aparece en su propio canal y permite reintentar. La sesión cerrada con revisión de calidad pendiente muestra ese estado antes de publicar sus resultados. Los estudiantes sin registro de una lista cerrada válida figuran como **No registrado** según DEC-18.

En pantallas estrechas, la tabla pasa a bloques por sección con Puerta y Aula al mismo nivel y el panel lateral ocupa el ancho disponible. Se mantienen los grupos de turno y los mismos controles.

## Recorridos de revisión

| Vista | Comprobación |
| --- | --- |
| [Detalle de sesión](http://127.0.0.1:47838/design/st-23/index.html?estado=sesion) | Estado, responsable, horas, cobertura y acceso a Monitor de aulas. |
| [Incidencia de Puerta](http://127.0.0.1:47838/design/st-23/index.html?estado=incidencia) | Hora del ingreso, segunda lectura y punto de control. |
| [Corrección de asistencia](http://127.0.0.1:47838/design/st-23/index.html?estado=correccion) | Comparar el registro actual y el propuesto, consultar el respaldo y confirmar la decisión con su motivo. Una aprobación modifica el conteo de Aula en la muestra. |
| [Justificación familiar](http://127.0.0.1:47838/design/st-23/index.html?estado=justificacion) | Mostrar el motivo y respaldo de ejemplo dentro del caso. La decisión se registra por separado de la asistencia. |
| [Exportación CSV/PDF](http://127.0.0.1:47838/design/st-23/index.html?estado=exportar) | Revisar rango, filtros, canal, cantidad de secciones por día y formato antes de simular la exportación. |
| [Error de Puerta](http://127.0.0.1:47838/design/st-23/index.html?estado=error-puerta) | Mantener Aula disponible para 4.º B, reintentar Puerta o preparar un reporte solo de Aula mientras dura el fallo. |
| [Carga](http://127.0.0.1:47838/design/st-23/index.html?estado=cargando) · [Vacío](http://127.0.0.1:47838/design/st-23/index.html?estado=vacio) · [Sin permisos](http://127.0.0.1:47838/design/st-23/index.html?estado=sin-permisos) | Distinguir la consulta en curso, la falta de resultados y el acceso restringido. |

Las decisiones y el reporte se simulan en el navegador con la muestra local. El flujo de integración deberá aplicar las reglas de autorización y auditoría de los contratos vigentes.

Fuentes de diseño. [Decisiones visuales](../frontend-decisions.md), [DEC-20](../../docs/adr/ADR-17.md), [DEC-22](../../docs/adr/ADR-19.md), [DEC-18](../../docs/adr/ADR-15.md), [supervisión y reportes](../../docs/07_supervision_y_portal_familiar.md) y [correcciones y justificaciones](../../docs/10_correcciones_justificaciones_y_discrepancias.md).

**Estado de la revisión** · Pendiente de aprobación del propietario.
