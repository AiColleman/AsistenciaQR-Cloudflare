# T-UX-04-D — Evidencia de diseño

**Estado:** REVIEW, pendiente de valoración y aprobación explícita del propietario.

## Histórico — revisión 01

El propietario solicita una pantalla profesional, formal, ordenada y con personalidad propia. Se entrega una maqueta local de escritorio en `public/design/st-04/index.html`, con estilos y comportamiento aislados en el mismo directorio. `design/ST-04/revision-01.md` documenta el alcance. Referencia visual: ST-03 revisión 02 y `design/frontend-decisions.md`.

La maqueta permite explorar un calendario sintético, seleccionar fechas y turnos, revisar estados y abrir diálogos de horarios, exenciones, historial y previsualización. No consulta servidores ni guarda datos; la confirmación está identificada como ejemplo. La vista previa no calcula impacto real. No incluye datos reales de menores ni horarios institucionales inventados.

## Comprobaciones

- `node --check public/design/st-04/review.js`: correcto.
- Lectura estructural con Python: IDs únicos, destinos de diálogos y recursos locales presentes; texto de confirmación simulada presente.
- Ejecución enfocada de `review.js` en Node con DOM simulado: navegación de meses, selección de fecha, cambio de turno, estado de error, previsualización y confirmación simulada correctos. No verifica presentación visual ni comportamiento real del navegador.
- `git diff --check`: correcto para archivos versionados; los nuevos archivos se comprobaron por lectura estructural.
- Detector Impeccable sobre `public/design/st-04/index.html`: sin hallazgos tras ajustar espaciado, contraste y jerarquía. Inter y Fraunces tienen excepciones específicas en el detector porque forman parte de la identidad aprobada en `design/frontend-decisions.md`.
- Sin navegador, capturas, servidor, suite global, build ni integración. Móvil postergado.

## Continuación

La candidata vigente es la revisión 02 en `public/design/st-04/index.html`; la revisión 01 se conserva con sus recursos en `public/design/st-04/revision-01.html`. Brief vigente: `design/ST-04/revision-02.md`.

La revisión 02 amplía el calendario, incorpora detalle lateral, selección de intervalos, comparación ilustrativa por contexto y pestañas de horarios/exenciones. Antes de la corrección del propietario se ejecutaron una vez 10 comprobaciones enfocadas con Node y DOM simulado (7 nuevas y 3 regresiones), todas correctas, además de sintaxis, referencias estructurales y detector. El detector requirió una corrección de espaciado y una reejecución. Estas comprobaciones no demuestran presentación visual ni funcionamiento en navegador.

El propietario reiteró que no se prueban los prototipos; esas ejecuciones se realizaron prematuramente y no se repetirán en esta etapa. Las pruebas quedan para la implementación posterior. Sin navegador, capturas, build, suite global, commit ni integración. RDD consultado: OFF global, sin cambios de preferencia.

El propietario debe revisar y valorar la revisión 02; cambios y aprobación se registran por separado. T-UX-03-I sigue en REVIEW para revisión visual de su integración. No existe aprobación de ST-04 ni autorización de integración.

## Cambio posterior de alcance — DEC-16

El 2026-11-05 el propietario confirmó que todos los estudiantes esperados deben registrar asistencia y que no existen exenciones individuales; aprobó el tratamiento de falta de ingreso al cierre de puerta. ST-04 debe centrarse en calendario y horarios, sin gestión de exenciones individuales, y comunicar incompatibilidades solo cuando ocurran. El código y las propuestas históricas permanecen como evidencia sin cambio. La adaptación de código y contratos y el tratamiento de datos históricos están pendientes; esta decisión no aprueba ni integra la pantalla. Ver [ADR-14](../../docs/adr/ADR-14.md).

Revisión documental realizada: lectura del catálogo JSON, enlaces relativos de los documentos principales e IDs afectados, y `git diff --check` sobre los archivos documentales actualizados: sin errores observados. El validador documental completo no se ejecutó porque al entorno Python le falta `yaml`; además escribe un informe global existente. No se instalaron dependencias ni se ejecutaron pruebas del prototipo o del producto para esta actualización.

## Prompt Figma Make posterior a DEC-16

Tras explicar la organización propuesta de calendario y horarios, el propietario respondió «si» a preparar el prompt detallado. Se preparó [ST-04-figma-ajustes.md](../../prompts/stitch/ST-04-figma-ajustes.md) para modificar la propuesta existente en Figma Make: una pantalla de escritorio, sin exenciones individuales, con lenguaje comprensible y datos sintéticos. La igualdad entre tardanza y cierre se identifica como regla pendiente de aclaración. El prompt solicita expresamente no ejecutar pruebas, build ni capturas automatizadas sobre el prototipo. Preparar el prompt no implica que haya sido enviado, que exista una nueva revisión, ni aprobación visual o integración.

## Contexto y habilidad para Figma Make

El propietario consultó si convenía añadir habilidades o archivos de contexto. Se prepararon para revisión una habilidad autocontenida [asistencia-escolar-ui.md](../../prompts/figma-make/asistencia-escolar-ui.md), con reglas reutilizables de diseño, y el [contexto específico de ST-04](../../prompts/figma-make/contexto-st-04.md). Son archivos para Figma Make, no una habilidad instalada en Codex. Una captura posterior del propietario mostró la habilidad en «Creado por ti» y el contexto abierto en un diálogo de creación de habilidad sin confirmar; no consta que se haya enviado el prompt o generado una revisión con ellos. No se ejecutaron pruebas del prototipo.

## Propuesta en Stitch tras agotarse los créditos de Figma

El propietario informó que se agotaron los créditos de Figma y propuso continuar con Stitch. Se adaptó el [prompt para Stitch](../../prompts/stitch/ST-04-stitch-2026.md), basado en DEC-16 y en una descripción textual de la dirección visual de Figma; no se adjuntó la imagen ni el código de Figma. Se creó el proyecto privado [ST-04 en Stitch](https://stitch.withgoogle.com/projects/353974042581631478) y se solicitó una sola pantalla de escritorio con `GEMINI_3_8_FLASH`.

La respuesta de la solicitud falló por transporte, pero una consulta posterior identificó la pantalla `projects/353974042581631478/screens/37e1ccac35bc4683b241546c66e68240`. No se repitió la generación. Pendiente: que el propietario vea y califique la pantalla; no se afirma fidelidad visual ni conformidad funcional. No se ejecutaron pruebas, no se integró el diseño y T-UX-04-D permanece REVIEW.

## Revisión local basada en la propuesta de Figma

Después el propietario rechazó también la nueva propuesta de Stitch y solicitó corregir la copia local del ZIP generado en Figma con Opus, conservando su estilo. La revisión está en `design/ST-04/figma-preview`: calendario en lenguaje sencillo, sin controles de exención individual, configuración de fecha o período, alcance y controles, y horarios independientes. El caso de una fecha futura con un control de ejemplo requiere revisión. La configuración por sección se presenta como pendiente en esta maqueta porque su modelo no representa secciones; no se extiende el cambio a todo el nivel.

Se inició Vite para consulta local en `http://127.0.0.1:47836/`. No se realizaron pruebas, build, typecheck ni inspección visual, por instrucción del propietario. La igualdad entre tardanza y cierre sigue pendiente de definición. T-UX-04-D permanece REVIEW: está pendiente la valoración del propietario y no se ha integrado en el sistema real.

El propietario informó que esa dirección no se podía abrir. El servidor anterior estaba en el entorno aislado; se inició otro fuera de ese entorno, limitado a `127.0.0.1:47837`, y la solicitud de disponibilidad devolvió HTTP 200. La apertura solicitada en Codex quedó en cola; esta comprobación no demuestra que la interfaz se haya renderizado ni constituye una prueba del prototipo.

El propietario pidió una presentación más limpia, semejante a producción, sin el bloque «Versión vigente», los datos de la versión ni el aviso principal de datos ilustrativos. Se retiraron esos elementos de la vista principal y se simplificaron las etiquetas del calendario, del año escolar y del encabezado de cuenta. Los avisos de simulación de acciones siguen indicando que no se guardan cambios reales. No se ejecutaron pruebas, build ni inspección visual; la pantalla permanece en REVIEW.

El propietario precisó que desea retirar las indicaciones de demostración de todos los recorridos y quitar el motivo del paso de confirmación de horarios. Se ajustó la maqueta sin conectar servicios ni ejecutar pruebas; los cambios de la maqueta siguen siendo temporales. La simplificación adicional de horarios de aula queda como propuesta para su decisión. En el contrato actual, reemplazar un horario sí exige motivo; esta diferencia debe resolverse antes de implementar y no se cambió el backend. La asistencia de aula se gestiona por sección y fecha, no por horario individual de cada docente.

Posteriormente el propietario confirmó una lista de aula por sección y día y aceptó no configurar horas de aula. La decisión se registró en [ADR-15](../../docs/adr/ADR-15.md); esta maqueta todavía requiere adaptación a ella. La modalidad de puntualidad sigue pendiente de decisión; no se hicieron pruebas ni se integró la pantalla.

El propietario pidió retirar el código que ya se hubiera avanzado sobre horas de aula. La maqueta se ajustó para ofrecer configuración de horas solo de ingreso; no se hizo inspección visual ni pruebas de prototipo. Los cambios de servicios locales y sus pruebas enfocadas se documentaron por separado en T-SCH-03, T-CLA-01, T-CLA-02 y T-SUP-01. La revisión visual y la integración de ST-04 siguen pendientes.

El propietario solicitó simplificar «Configurar fecha»: elegir una sola fecha, indicar si habrá clases y aplicar el cambio a todo el colegio o a un turno. La maqueta presenta esas opciones y un resumen antes de confirmar; retira el acceso a configuración por período. El resumen explica el efecto sobre ingreso y aula, que siguen siendo controles independientes. Las fechas con posibles registros existentes permanecen pendientes de revisión, sin modificar el historial. La maqueta usa datos en memoria y no guarda cambios reales. No se ejecutaron pruebas, build, typecheck ni inspección visual; la valoración del propietario y la integración siguen pendientes. El contrato real de calendario exige un motivo, por lo que debe reconciliarse con esta propuesta antes de integrarla. La puntualidad de aula sigue pendiente de decisión (DP-02).


El propietario solicitó reorganizar «Configurar fecha» en cuatro pasos y mostrar una confirmación breve con check, sonido y desvanecimiento al finalizar. La propuesta separa fecha, clases, alcance y revisión; el aviso de éxito aparece solo cuando el cambio de la maqueta se aplica, y los casos que requieren revisión conservan su estado pendiente. Pendiente de valoración del propietario; no hay persistencia ni integración real. No se ejecutaron pruebas, build, typecheck ni inspección visual del prototipo.


El propietario indicó: «si ya paso una fecha el sistema no debe permitir por nada del mundo configurar esa fecha» y pidió un aviso superpuesto y un check de éxito que se desintegre en partículas. La maqueta bloquea el avance y la confirmación de fechas anteriores a su fecha de referencia ficticia, y presenta el aviso y la animación solicitados. La restricción real del sistema y el reloj del servidor quedan pendientes de implementación y verificación; esta revisión no modifica el backend. No se ejecutaron pruebas, build, typecheck ni inspección visual del prototipo. Pendiente la valoración del propietario.


El propietario pidió que, al intentar configurar desde el calendario una fecha pasada, se muestre directamente un aviso para escoger una fecha desde hoy en adelante, sin abrir primero el formulario. La maqueta presenta ese aviso y devuelve al calendario. Pendiente de valoración; sin pruebas ni inspección visual del prototipo.
Corrección posterior del aviso de fecha pasada: se retiró el contenedor de tarjeta de ancho limitado dentro del diálogo para que el contenido ocupe todo el cuadro, sin la franja vacía a la derecha ni una segunda sombra. Lectura estructural realizada; sin pruebas ni inspección visual del prototipo. Pendiente de valoración del propietario.



ST-04 — confirmación unificada autorizada por «para cualuier accion debe ser asi hazlo»: se creó SuccessFeedback para las confirmaciones exitosas de fecha y horario de ingreso. Presenta check verde flotante sin tarjeta, mensaje específico («Fecha configurada con éxito» / «Horario de ingreso configurado con éxito»), sonido breve y fragmentos de la silueta que caen y giran antes de desaparecer. Los casos pendientes de revisión y los errores no disparan el efecto. El aviso se limpia al terminar o cancelar; respeta movimiento reducido. Se retiró la confirmación rectangular anterior de DateConfigDialog. Comprobación: lectura estructural de componente, callbacks y estilos; sin pruebas, build, typecheck ni navegador por indicación del propietario sobre prototipos. Persistencia e integración real siguen pendientes; T-UX-04-D permanece REVIEW, siguiente acción: valoración visual del propietario de este mismo ID. Risk: none (retroalimentación local de la maqueta).


ST-04 — revisión de la confirmación: el propietario prefirió nuevamente la referencia de check verde animado con confeti, dentro de una ventana pequeña y de aspecto profesional. Se sustituyó la propuesta flotante de fragmentación por un diálogo compacto de 320 px, check verde con dibujo progresivo, confeti discreto, mensaje específico y sonido breve. Es una adaptación SVG local inspirada en la referencia de LottieFiles, no una importación de su archivo. Se conserva el componente común de fecha y horario y los estados pendientes sin éxito. Sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D sigue REVIEW; siguiente paso: valoración del propietario. Risk: none (presentación local de la maqueta).


Aprobación parcial del propietario: «ahora sie sta bien» acepta la confirmación compacta de éxito (check verde, mensaje específico y sonido). Esta aprobación no cierra el diseño completo de ST-04. El propietario propone revisar el calendario con días de clase verdes, feriados diferenciados y menos texto dentro de las fechas, y solicita sugerencias antes de continuar. El calendario no se modificó; T-UX-04-D sigue REVIEW.


ST-04 — calendario: el propietario autorizó «adelante, aplica el calendario peruano de feriados ya». Se aplicó la propuesta de casillas limpias: número centrado, ícono discreto, verde suave para clases, ámbar para feriados nacionales, gris para fechas sin clases y borde carmín de selección sin sustituir el color del estado. Los cambios parciales y los conflictos conservan señales propias y el detalle de puerta/aula. Se conservaron los encabezados de los días, la navegación de teclado y los nombres accesibles; se retiraron los rótulos repetidos dentro de las casillas. El nombre del feriado aparece en el detalle lateral y en la ayuda de la fecha.

El conjunto local incluye los 16 feriados nacionales de 2026: 01/01, 02/04, 03/04, 01/05, 07/06, 29/06, 23/07, 28/07, 29/07, 06/08, 30/08, 08/10, 01/11, 08/12, 09/12 y 25/12. No se incluyeron automáticamente días no laborables compensables ni feriados regionales. Fuentes verificadas: [El Peruano: calendario desde mayo](https://www.elperuano.pe/noticia/294486-feriados-2026-en-peru-habra-fin-de-semana-largo-por-el-dia-del-trabajo-en-mayo), [Semana Santa 2026](https://elperuano.pe/noticia/291141-semana-santa-2026-en-peru-cuando-sera-el-proximo-fin-de-semana-largo) y [Año Nuevo 2026](https://elperuano.pe/noticia/286039-fin-de-semana-largo-el-2-de-enero-del-2026-sera-dia-no-laborable).

Archivos: `Calendar.tsx`, `DateDetail.tsx` y `lib/model.ts` dentro de `design/ST-04/figma-preview/src`. Verificación: cotejo documental de fechas y lectura estructural del código; sin pruebas, build, typecheck ni inspección visual del prototipo por indicación del propietario. No hay cambios en persistencia o backend. T-UX-04-D sigue REVIEW, pendiente de valoración visual de esta revisión. Risk: none (presentación y datos locales de la maqueta).


ST-04 — aclaración del calendario: el propietario pidió mostrar el nombre del feriado o el motivo dentro de la fecha y explicar «Cambio especial». Las fechas excepcionales ahora presentan ese nombre o motivo (máximo dos líneas visibles; detalle completo accesible y en el panel lateral), sin repetir rótulos en los días ordinarios. Los cambios que afectan solo un calendario incluyen «Solo ingreso» o «Solo aula». La leyenda se renombró a «Solo ingreso o aula · el otro mantiene su calendario», para explicar la independencia de ambos. Se ajustó la altura de casillas para esos textos y se acortó la ayuda nativa al motivo. Lectura estructural realizada; sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D permanece REVIEW, pendiente de valoración del propietario. Risk: none (contenido y presentación de la maqueta).


ST-04 — el propietario ordenó «quita eso de «Cambio especial» eliminalo». Se retiró de la leyenda la categoría que se había renombrado a «Solo ingreso o aula» y se eliminaron los ejemplos sintéticos de cambios parciales (8, 21, 22 y 27 de mayo) y sus referencias en el historial ilustrativo. La leyenda conserva con clases, feriado y sin clases. Esto solo ajusta la maqueta: no cambia reglas de independencia entre ingreso/aula, backend ni datos históricos reales. Lectura estructural realizada; sin pruebas, build, typecheck ni inspección visual. T-UX-04-D sigue REVIEW. Risk: none.


ST-04 — simplificación del detalle autorizada con «adelante»: DateDetail conserva fecha, año/nivel/turno, estado del día, nombre del feriado o motivo y horario de ingreso. Se retiraron las dos columnas de explicaciones, el bloque obsoleto de puntualidad de aula, los párrafos de funcionamiento y el pie sobre independencia. Las fechas anteriores a la referencia muestran «Solo consulta» y no presentan acciones de configuración o resolución; las actuales y futuras conservan la acción correspondiente. Los conflictos siguen visibles con un aviso breve. El flujo de configuración mantiene su revisión de impacto y los bloqueos existentes. Verificación: lectura estructural de estados, acciones y contenido; sin pruebas, build, typecheck ni inspección visual del prototipo por indicación del propietario. No se modificaron backend ni datos persistidos. T-UX-04-D permanece REVIEW; próximo paso: valoración del propietario. Risk: none.


ST-04 — nueva composición lateral autorizada con «aplicalo aver»: se aplicó la combinación recomendada de fecha visual, horario de ingreso en tres hitos y agenda de hasta tres próximos feriados o suspensiones. App.tsx separa calendario y panel en superficies con altura propia. DateDetail muestra el número del día destacado, conserva el estado/motivo y «Solo consulta» para fechas pasadas; los hitos de ingreso usan las horas disponibles o guiones. «Configurar horario» solo aparece sin horario y para fechas permitidas; abre el formulario con vigencia desde la fecha seleccionada. La agenda usa el nivel/turno y cambios locales vigentes, parte de la fecha seleccionada o de referencia (la posterior), omite fines de semana ordinarios y permite seleccionar cada fecha en el calendario. No se agregó contador mensual. Sin datos inventados ni nuevas dependencias. Verificación: lectura estructural de datos, callbacks, estado vacío y bloqueo de acciones en fechas pasadas; sin pruebas, build, typecheck ni inspección visual del prototipo por instrucción del propietario. T-UX-04-D sigue REVIEW; próximo paso: valoración visual del propietario. Risk: none (composición y navegación de la maqueta local).


ST-04 — el propietario pidió mostrar la hora configurada actualmente para mañana y tarde. La sección «Horarios vigentes de ingreso» presenta simultáneamente Primaria · Mañana y Secundaria · Tarde, con apertura, tardanza y cierre cuando existen, o un único estado sin horario por turno. La lectura usa scheduleAt con la fecha de referencia de la maqueta (visible en el encabezado), independientemente de la fecha y turno seleccionados en el calendario. Las configuraciones futuras se identifican como programadas y no se muestran como vigentes; cada turno abre su propio formulario, con la guarda de sesión existente. Se retiró la presentación extensa y sus explicaciones repetidas. Lectura estructural de filtros de vigencia y callback por turno; sin pruebas, build, typecheck ni inspección visual del prototipo. Backend y persistencia sin cambios; T-UX-04-D sigue REVIEW. Risk: none.


ST-04 — el propietario confirmó que todos los avisos flotantes del tipo «Se canceló la configuración» deben desaparecer solos con desvanecimiento. Toast ahora controla su cierre: inicia la salida a los 5,7 segundos y desvanece durante 300 ms; el cierre manual usa el mismo efecto. Pausa la cuenta mientras el aviso tiene el puntero o foco, y limpia temporizadores al desmontar. Se retiró el temporizador abrupto de App y se estabilizó el callback. Alcance: todos los avisos que usan Toast, sin alterar los diálogos de confirmación o bloqueo. Verificación: lectura estructural de estados y limpieza; sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D sigue REVIEW, pendiente de valoración del propietario. Risk: none.


2026-11-07 — El propietario indicó «ahora ntegralo»: queda aprobada la revisión vigente de escritorio para integración. Referencia final en design/ST-04/revision-aprobada.md y seguimiento en odd/tasks/st-04-horarios-integrados.md, con los mismos IDs D/I. T-UX-04-D conserva REVIEW hasta su cierre versionado; T-UX-04-I no inicia cambios de código mientras se resuelve la contradicción del motivo: formularios aprobados sin campo frente a contratos que exigen motivo de al menos diez caracteres. No se modificaron servicios, datos, configuración de seguridad ni estado de RDD.


Cierre T-UX-04-D — 2026-11-07: aceptación de la revisión vigente por «ahora ntegralo», complementada por la instrucción que hace autoritativo el frontend aprobado para ST-04. Referencia final en design/ST-04/revision-aprobada.md. Lectura estructural de archivos y recursos; pruebas de código no aplicables a esta aceptación de diseño, sin navegador/capturas automáticas. La integración y su validación funcional/visual se demostrarán en T-UX-04-I. Se excluyen .pnpm-store, node_modules, cachés, logs y salidas compiladas de la referencia versionada. Estado de diseño: DONE.
