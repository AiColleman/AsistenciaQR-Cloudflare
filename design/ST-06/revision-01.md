# ST-06 — Matrícula, historial y promoción · revisión 01

Estado **histórico**. Primera propuesta, reemplazada por la [revisión 02](revision-02.md) después de DEC-19. Las variantes de esta nota describen aquella versión.

## Brief de la revisión

Diseñar para administración una pantalla que permita buscar un estudiante por nombre o código, consultar su historial por año, sección, turno, fechas y estado, y revisar los formularios de matrícula y traslado. Ubicar la promoción anual en una vista del mismo módulo. La promoción vincula secciones de origen y destino, presenta un paso explícito de revisión y solicita confirmación por separado. Un traslado conserva el historial y no modifica el padrón de una jornada abierta. La promoción crea matrículas para el nuevo año y conserva el año de origen y sus asistencias. El cierre anual se mantiene como operación independiente.

Usar el marco institucional aprobado de ST-04 y ST-05, con el menú de cinco opciones, borgoña y marfil, Fraunces para títulos e Inter para controles. Respetar la preferencia de una pantalla lista para revisión sin nombres de ejemplo, controles de demostración ni datos personales. Mantener la composición adaptable, los controles con etiquetas y el foco nativo de los diálogos (brief original `prompts/stitch/ST-06.md`, retirado por [DEC-20](../../docs/adr/ADR-17.md)).

## Recorridos disponibles

- **Matrícula e historial.** Estado inicial sin estudiante seleccionado, búsqueda y acceso a los diálogos de nueva matrícula y traslado.
- **Promoción anual.** Años de origen y destino, asignaciones sección a sección y pasos de definición, revisión y confirmación.

Las selecciones y resultados de la maqueta permanecen vacíos. La búsqueda informa que la pantalla aún no tiene conexión con los datos del colegio. Los cambios del formulario se limitan a la página y no se realiza ninguna escritura. La confirmación está deshabilitada mientras no haya resultados que revisar.

## Variantes por URL

Sufijos usados en la primera propuesta para sus estados de diseño.

| Estado | Sufijo |
|---|---|
| Matrícula con fechas solapadas | `?estado=solapamiento` |
| Traslado y jornada abierta | `?estado=jornada-abierta` |
| Año cerrado para matrícula | `?estado=ano-cerrado` |
| Revisión de promoción | `?vista=promocion&estado=revision` |
| Estudiantes sin destino | `?vista=promocion&estado=sin-destino` |
| Cambios masivos | `?vista=promocion&estado=cambios-masivos` |
| Año de destino cerrado | `?vista=promocion&estado=ano-cerrado` |
| Diálogo de confirmación | `?vista=promocion&estado=confirmar` |
| Carga, vacío, error, desconexión, sesión vencida, permiso, conflicto o éxito | `?estado=cargando`, `vacio`, `error`, `sin-conexion`, `sesion-vencida`, `sin-permiso`, `conflicto` o `guardado` |

El error de fechas se muestra en el formulario de matrícula al ingresar un fin anterior al inicio. La estructura responde a escritorio, tablet y móvil con reflujo de columnas y formularios. Los datos que se conecten posteriormente deberán admitir nombres largos sin que oculten estado ni acciones.

## Archivos y alcance

- `public/design/st-06/index.html`, `styles.css` y `prototype.js`.
- Usa los estilos base de `public/design/st-05/styles.css` para conservar el marco aprobado. La revisión se sirve desde `public/design`.
- La persistencia, permisos, revalidación de conflictos, resultados por estudiante y aceptación en tamaños objetivo corresponden a la implementación y revisión autorizada.
