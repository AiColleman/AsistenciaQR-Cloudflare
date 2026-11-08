# ST-05 — Estudiantes y fotografía · revisión 01

Estado: **DONE**. El propietario aprobó la revisión vigente para integración con «APRBADO IMPLEMENTALO».

## Referencia y alcance

La propuesta conserva la identidad visual aprobada de `design/ST-04/figma-preview`: paleta institucional, tipografías Fraunces e Inter y las cinco opciones del lateral. La pantalla de estudiantes presenta búsqueda, filtro de estado, listado y ficha seleccionada.

El prototipo permite revisar los recorridos de creación y edición, selección de fotografía y desactivación con motivo. La edición conserva código y documento como datos de solo lectura, conforme al contrato actual. La carga muestra JPG, PNG o WebP de hasta 2 MB; su validación definitiva, autorización, recodificación y tratamiento privado corresponden a la implementación.

Los datos son ejemplos inventados. Las acciones afectan solo la memoria temporal de la vista: no se envían al servidor ni se guardan. El selector de la banda de revisión permite consultar variantes de carga, vacío, conexión, servidor, sesión, permiso y edición concurrente. Los campos permiten ver errores por código duplicado, archivo rechazado y motivo incompleto; el listado incluye un nombre largo y estudiantes sin foto.

## Archivos

- `public/design/st-05/index.html`
- `public/design/st-05/styles.css`
- `public/design/st-05/prototype.js`
- `prompts/stitch/ST-05.md` — brief vigente.

La composición incluye reglas para escritorio, tablet y móvil, pero no se inspeccionó visualmente en ningún tamaño. No hay integración con las API ni aprobación visual registrada.

## Comprobaciones y límite

Antes de la instrucción «NO CORRAS PRUEBAS», se ejecutaron `node --check` sobre el JavaScript y una lectura estructural del HTML; ambas finalizaron sin errores. El detector estático de diseño señaló una advertencia de espacio en el encabezado del listado; se ajustó el CSS sin volver a ejecutar el detector. No se hicieron pruebas funcionales, capturas ni inspección en navegador. Por instrucción posterior del propietario no se ejecutaron más pruebas del prototipo; las pruebas corresponden a la implementación posterior a su aprobación.

## Actualización para revisión — 2026-11-08

Por indicación del propietario se retiraron los nombres ficticios y los controles de estados de diseño. La pantalla inicia vacía y presenta un buscador separado de DNI y un filtro de turno: Todos, Mañana y Tarde. Sigue sin conexión a datos reales; el turno deberá obtenerse de la matrícula vigente durante la implementación. No se ejecutaron pruebas. Un hook de diseño instalado se activó automáticamente al editar. La aprobación permanece pendiente.

## Aprobación para integración — 2026-11-08

El propietario aprobó la revisión vigente con «APRBADO IMPLEMENTALO». La integración debe conservar el diseño aprobado, sus filtros DNI y turno y las reglas de privacidad. La aprobación visual no acredita persistencia, permisos ni pruebas de implementación.
