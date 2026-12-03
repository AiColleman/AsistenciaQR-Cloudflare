# ST-15 · Aula docente · Revisión 04

Propuesta solicitada por el propietario: «hazlo en figma como veniamos haciendolo 221st etc que propons». Aprobada para integración con «adelante» e integrada el 2026-12-03.

[Prototipo interactivo](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=403%3A122&node-id=403-149&starting-point-node-id=403%3A149) · [Diseño editable](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=403-149) · [Fuera de horario](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=403-1113).

- Conserva el marco institucional, los colores y variables existentes, Fraunces e Inter y el cuaderno 2D editable aprobado.
- Sustituye la lista larga por seis grados desplegables. Un grado abierto muestra cuatro filas compactas de sección, alumnado, estado y acción. Los encabezados permiten cambiar de grado o contraerlo; 42 conexiones de navegación.
- El ejemplo de mañana muestra exclusivamente Primaria: 480 estudiantes y 24 secciones. La vista fuera de horario no contiene listas y anuncia la próxima apertura y actualización automática. Las horas reflejan la configuración local vigente.
- Referencias 21st consultadas: [Accordion de shadcn](https://21st.dev/@shadcn/components/accordion) y [Records Table](https://21st.dev/@theshanelevine/components/records-table). Se adaptaron la jerarquía de desplegables y las filas compactas al sistema visual existente; no se instaló código externo.
- Prototipo centrado en la elección de grado/sección. El registro y cierre de asistencia conservan su diseño aprobado en la revisión 03. La revisión se integró en `TeacherClassroomScreen.tsx` con grupos, cantidades, horarios y estados reales del servidor, sin valores del ejemplo fijados en el código.

Verificación: capturas de composición en Figma y lectura estructural de estados, instancias, texto editable y conexiones. No aplican pruebas de backend; no se ejecutaron pruebas de frontend ni se abrió el navegador local.

Integración: `npm.cmd run typecheck` PASS y `git diff --check` PASS. Se conservaron las acciones y confirmaciones existentes. Los encabezados permiten expandir y contraer un grado, con controles accesibles y filas adaptadas a móvil; los estados y responsables de cada sección siguen visibles. El cuaderno usa el recurso local aprobado. El próximo horario proviene de `nextOpeningAt`, y el refresco automático sigue en el controlador existente. No se modificaron API, permisos, calendario ni datos almacenados. `Risk: none`.

Comprobación local final: `/workspace` HTTP 200. Recurso PNG no vacío verificado con metadatos 242 × 154. Las primeras sondas HTTP desde el entorno restringido agotaron el tiempo; la comprobación local con acceso autorizado respondió correctamente. Se cerró la instancia auxiliar de desarrollo y se conservó la instancia original del puerto 3000.
