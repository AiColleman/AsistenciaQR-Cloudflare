# ST-26 · Portal familiar · Historial

**E6 · Revisión 07 · Aprobada**

El propietario pidió «aver diseñalo ordenado» y aprobó integrarlo con «integralo». Historial organiza la consulta alrededor del mes y el estudiante elegidos.

- El nombre del mes abre un desplegable anclado con los meses disponibles y un check en el mes actual. La misma tarjeta reúne los totales separados de Puerta y Aula. Las faltas muestran cuántas son justificadas. La carpeta 2D queda al lado de los totales.
- Los totales funcionan como filtros y resaltan sus fechas en el calendario compacto. La selección lleva un check y «Ver todas» restablece las fechas. Las marcas y la leyenda identifican cada control.
- Cualquier fecha del mes abre una ficha centrada con desenfoque. La ficha muestra sección, estado y hora de ingreso de Puerta, y estado y hora de registro de Aula cuando existen. Las horas tienen segundos. Los días sin clase, los feriados y los registros sin hora muestran su estado correspondiente.
- El selector con la personita 2D reutiliza el diseño de Calendario. Elegir otro estudiante conserva el mes.

Los filtros se inspiran en [Chip Filter de 21st](https://21st.dev/@amankaushik481/components/chip-filter). La carpeta de registros es editable y reutiliza las formas de papel del Portal familiar.

El prototipo usa dos estudiantes ficticios y diez meses de ejemplo, de marzo a diciembre de 2026. Podés abrir «Noviembre 2026» para ir a otro mes o consultar el 17 de noviembre para ver dos horas con segundos. Se verificaron los 20 desplegables, las 612 fechas seleccionables, los enlaces y el centrado de las fichas en las 41 variantes de diseño. **Pruebas de código** · N/A para esta revisión de diseño.

Para la integración, los meses provienen de `availableMonths`. La ficha usa `gate.recordedAt` para la hora de ingreso y `classroom.recordedAt` para la hora del registro de Aula, en la zona horaria escolar.

El selector «Año lectivo» precede al mes. Por defecto se selecciona el año vigente del estudiante, si está disponible. Cada año ofrece sus propios meses y sus propios registros. Si se elimina un padrón, Historial selecciona un año disponible.

[Prototipo interactivo](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=316%3A122&node-id=316-784&starting-point-node-id=316%3A784) · [Diseño editable](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=316-784)
