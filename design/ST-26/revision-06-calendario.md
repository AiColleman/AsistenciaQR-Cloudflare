# ST-26 · Portal familiar · Calendario

**E6 · Revisión 06 · Aprobada**

El propietario pidió «diseña la siguiente pantalla, como seria» y aprobó integrarla con «integralo». Calendario usa el marco institucional de Hoy y conserva el selector de estudiante.

- El mes se consulta en una cuadrícula con navegación mensual y acceso a Hoy. Los días de clase, los fines de semana y los feriados tienen estilos diferenciados. La fecha seleccionada lleva un borde borgoña y el día actual conserva su etiqueta.
- Cada fecha lectiva con resultados tiene marcas independientes para Puerta y Aula. La ficha visible al lado de la cuadrícula muestra el estado completo, la hora de ingreso, la sección y la nota pública cuando corresponde.
- Los feriados muestran su nombre en la cuadrícula y su condición en la ficha. Una lista en curso se muestra como pendiente. Una lista cerrada presenta el resultado correspondiente.
- El selector muestra una personita 2D junto al nombre y la sección. Abre un diálogo centrado con desenfoque y marca el estudiante activo con un check. Elegir otro estudiante conserva el mes consultado.
- La ficha comienza a la misma altura que el mes. La hoja de asistencia con lupa queda integrada al pie de la ficha, sobre un fondo marfil. La figura conserva su posición al consultar otra fecha.
- La leyenda de Puerta, Aula y sus estados ocupa una franja alineada bajo la cuadrícula.

La navegación y el orden de la cuadrícula toman como referencia [Event Calendar de 21st](https://21st.dev/@clevision/components/shadcn-studio-event-calendar-01). El selector reutiliza el componente aprobado en Hoy, basado en [Select de 21st](https://21st.dev/@anubra266/components/select-1).

El prototipo usa dos estudiantes ficticios. Se pueden probar el 7, 8, 9, 10 y 25 de diciembre de 2026 y el 30 de noviembre. Se verificaron en Figma la estructura de ambas cuadrículas, los nombres de los feriados, las fichas de ejemplo, el cambio de mes y el selector. **Pruebas de código** · N/A para esta revisión de diseño.

Se comprobó la posición fija de la ilustración de 246 × 148 px, la separación con la nota del colegio y la alineación de la leyenda en las doce variantes. Componente editable en Figma `305:2311`.

Se verificaron el icono de 21 px junto a los datos del estudiante y el enlace al diálogo en las doce variantes. Selector editable en Figma `309:2531`.

[Prototipo interactivo](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=298%3A122&node-id=298-775&starting-point-node-id=298%3A775) · [Diseño editable](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=298-775)
