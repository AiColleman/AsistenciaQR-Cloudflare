# T-UX-04-I — Integración de horarios y calendario

Estado: **DONE** por aprobación explícita del propietario. La prueba de teclado real se omitió por su instrucción y no se declara realizada. T-UX-04-D se cerró en `98416e9f04b4996e1fe1c06e0a7426a48c97bba8`.

La pantalla administrativa consulta datos reales de calendario y horarios de mañana/tarde; distingue horarios futuros e historia. El cambio de fecha u horario usa vista previa, impacto, revisión y confirmación antes del éxito. El servidor rechaza fechas pasadas y cambios con impacto de asistencia que requieren revisión. Revalida sesión, MFA, permiso, versión e idempotencia; audita autor, instante y estados, sin exigir un motivo escrito. El evento `CalendarConfigurationCommitted.v1` y su entrega se registran en la misma transacción. El calendario conserva los alcances de puerta y aula, los datos históricos y los feriados nacionales de 2026 incluidos en la referencia aprobada.

Archivos principales: `public/workspace/calendar.{js,css}`, `public/workspace/{index.html,workspace.js}`, `src/server/structure/calendar_*.ts`, `src/server/structure/national_holidays.ts`, rutas `src/app/api/v1/calendar/` y `schedules/`, migración `046_st04_calendar_configuration`, contratos API/eventos y pruebas enfocadas. El commit que contiene esta evidencia es el de la integración; no incluye los cambios ajenos de la copia de trabajo.

## Verificación funcional

Entorno: PostgreSQL 18 temporal, aislado en loopback, migraciones 001–046 y datos sintéticos. No se usaron datos reales ni la base habitual.

**Pruebas nuevas:** `npm test -- tests/unit/calendar-http.test.ts`: 4/4. `npm test -- tests/unit/calendar-client.test.ts tests/unit/workspace.test.ts`: 28/28 (13 del calendario, 2 de navegación ST-04 y 13 casos previos). `npm test -- tests/unit/calendar-contract.test.ts tests/unit/calendar-client.test.ts`: 16/16 después de corregir tipos y contratos. `npm test -- tests/integration/calendar-st04.test.ts`: 10/10 después de corregir el evento transaccional.

**Regresiones afectadas:** `structure-sch-03`: 9/9; `structure-sch-04`: 7/7; `classroom-cla-02`: 13/13; `gate-gat-01`: 9/9. Tres casos seleccionados de `gate-gat-04`: 3/3, con 7 omitidos por el filtro. Las pruebas de puerta y aula cubren el alcance por turno y conservan sus controles independientes.

**Reejecuciones justificadas:** los módulos de interfaz y calendario se repitieron después de corregir tipos y el evento. La prueba puntual de outbox pasó 1/1 con 9 casos filtrados. Se observaron primero fallos en consulta de año cerrado, revocación retroactiva, cambio de alcance posterior al preview y contrato del evento; se corrigieron y sus pruebas afectadas pasaron. El arranque inicial de Vitest falló con `spawn EPERM` dentro del aislamiento; la ejecución local autorizada fuera de él pasó. `npm run typecheck`: correcto tras corregir tres errores en el fixture de pruebas.

**Contratos:** lectura sintáctica de OpenAPI mediante YAML y comprobación de referencias y operaciones contra `operaciones.json`; las operaciones ST-04 coinciden. Se detectó una divergencia anterior a esta tarea: `listRoomAssignments` aparece en OpenAPI y no en `operaciones.json`; se comprobó también en la base `98416e9`. El validador documental completo no se ejecutó: sus dependencias Python no están instaladas.

**Verificación independiente:** el verificador comprobó aislamiento entre colegios, rechazo de confirmación por otro actor, revocación de permisos después del preview sin escrituras, conservación de intervalos al insertar un horario intermedio y equivalencia histórica con la base. Detectó el contrato API obsoleto; se corrigió y la revisión acotada confirmó la correspondencia de API y evento. Riesgo: elementos 1–4 (configuración persistida, permisos, contratos compartidos y concurrencia).

## Pendiente y continuación

Falta la valoración visual del propietario de la implementación de escritorio, incluida la navegación con teclado. No se abrió el navegador, no se generaron capturas y no se ejecutó la suite global. Móvil sigue postergado. No iniciar otra tarea hasta resolver la revisión de T-UX-04-I; la siguiente pantalla prevista es T-UX-05-D, sujeta a dependencias.

## Corrección del menú lateral — 2026-11-07

El propietario indicó «RECUERDA CCOMO ERA ENTES Y SOLUCIONALO» después de advertir que los íconos eran iguales. Se recuperaron íconos diferenciados de la revisión aprobada ST-00 y los conceptos de inicio, estructura y calendario de ST-04. La navegación, los nombres y los permisos se conservaron. Archivos: `public/workspace/workspace.js` y `tests/unit/workspace.test.ts`.

Prueba nueva: primero falló al detectar un solo ícono para las ocho opciones de administrador; después pasó. Pruebas y regresiones: `npm test -- tests/unit/workspace.test.ts`, 16/16; `node --check public/workspace/workspace.js` y `git diff --check`, correctos. Verificación independiente: 26 combinaciones de perfil/opción con SVG explícito y distinto dentro de cada perfil; navegación y selección iguales a la base `7ab2626`. No se abrió el navegador ni se ejecutó la suite global para esta corrección. La valoración visual del propietario sigue pendiente. Riesgo: elemento 3, menú compartido entre perfiles.

## Organización del menú lateral — 2026-11-07

Se interpretó la autorización «ADELANTE» como permiso para agrupar accesos. Se añadieron submenús de Asistencia y Estudiantes que no figuraban en las referencias; el propietario rechazó esa interpretación posteriormente. El registro siguiente documenta su corrección.

Prueba nueva: la verificación de cinco opciones y grupos falló antes del cambio y pasó después. Pruebas y regresiones: `npm test -- tests/unit/workspace.test.ts`, 17/17; `node --check public/workspace/workspace.js` y `git diff --check`, correctos. La verificación independiente comprobó los ocho destinos de administrador, apertura y cierre de grupos, y comparó 128 configuraciones de perfil/capacidades y 2.304 selecciones con la base `bf360b8`. Sin navegador, lector de pantalla ni suite global; la valoración visual y de teclado real sigue pendiente. Se conserva como observación previa que actualizar el espacio puede reemplazar el menú y perder el foco. Riesgo: elemento 3, navegación compartida.

## Corrección según las referencias — 2026-11-07

Tras indicar «NO NO ERA ASI» y solicitar revisar ST-03 y ST-02, el propietario autorizó «ADELANTE» para corregir el lateral según ST-03 y ST-04. El administrador ve Mi espacio, Asistencia, Estudiantes, Estructura escolar y Configuración; solo Configuración muestra Horarios y calendario. Las secciones de Asistencia y Estudiantes indican que aún no están habilitadas; no se inventaron sus pantallas. Los demás perfiles conservan su navegación.

La prueba nueva detectó primero el menú incorrecto y luego pasó. `npm test -- tests/unit/workspace.test.ts`: 17/17; `node --check public/workspace/workspace.js` y `git diff --check`, correctos. La verificación independiente comparó las referencias aprobadas, comprobó Estructura y Horarios y contrastó 96 combinaciones de perfil y capacidades y 416 selecciones con la base `a308655`. No se abrió navegador ni se ejecutó la suite global para esta corrección; quedan pendientes la valoración visual y la comprobación de teclado real. Riesgo: elemento 3, navegación compartida.

## Fidelidad de diálogos y calendario — 2026-11-07

El propietario rechazó la presentación integrada y solicitó recuperar la aprobada. Se contrastaron las capturas con Engram y el prototipo ST-04: se restauraron las tarjetas de turno, clases y alcance, el indicador visual de pasos del horario, la fecha inicial procedente del día del servidor, las celdas ordinarias sin etiquetas repetidas y la confirmación compacta correspondiente a cada cambio. La confirmación aparece solo después de la respuesta de guardado validada. No se cambiaron servicios, permisos ni contratos.

**Pruebas nuevas:** cinco casos en `tests/unit/calendar-client.test.ts`; el primer RED enfocado tuvo 10 fallos y 8 aprobaciones. **Regresiones afectadas:** 13 casos existentes. **GREEN:** `npm test -- tests/unit/calendar-client.test.ts`, 18/18. **Reejecución:** los mismos 18 casos pasaron después de corregir la captura de campos vacíos y el fixture; el arranque inicial dentro del aislamiento falló por `spawn EPERM` y la ejecución autorizada fuera de él funcionó. `node --check public/workspace/calendar.js` y `git diff --check` pasaron. No se ejecutó la suite global.

**Verificación independiente:** `node C:\Users\yaran\AppData\Local\Temp\st04-verify-d6a2bed2da0a409e8b10716a351d76be\probe.cjs` terminó con código 0 usando una copia temporal: comparó cliente API y paneles con `f33b56c`, confirmó que no se escriben fechas pasadas y verificó que un commit fallido, la cancelación del audio pendiente y la salida durante un commit no produzcan una confirmación falsa. El servidor local devolvió 200 para el archivo actualizado y 302 en el acceso de demostración. No se abrió el navegador ni se inspeccionó visualmente; quedan pendientes la aprobación del propietario, el teclado real y la reproducción audible en navegador.

**Archivos y reversión:** `public/workspace/calendar.js`, `public/workspace/calendar.css` y `tests/unit/calendar-client.test.ts`, junto con esta evidencia y la continuidad de T-UX-04-I. La corrección puede revertirse como una unidad sin modificar backend ni trabajo ajeno. Riesgo: elementos 3 y 4, por interacciones compartidas y temporización asíncrona de la confirmación.

## Aprobación visual de la implementación

El propietario revisó la pantalla corregida y confirmó «YA LO REVISE ESTA OK». Se registra su aprobación visual de T-UX-04-I. No se infiere que haya probado el teclado ni el sonido: la comprobación de teclado real sigue pendiente, y no se ha comprobado la reproducción audible en navegador. No se ejecutaron pruebas adicionales para este registro.

## Cierre por aprobación del propietario — 2026-11-08

El propietario confirmó «YA LO REVISE ESTA OK» y, consultado por la comprobación de teclado, indicó «OLVIDALO Y APRUEBALO TODO, GASTAS TOKENS DEMASIADO». Se registra su aprobación y se cierra T-UX-04-I por su instrucción. La prueba de teclado real y la reproducción audible en navegador no se realizaron; la revisión móvil sigue postergada. Se conservan las pruebas enfocadas y la verificación independiente documentadas arriba. Este registro no ejecutó nuevas pruebas. Próxima tarea de diseño: T-UX-05-D, Estudiantes y fotografía.

## Revisión React de E3 · 2026-12-01

El propietario autorizó la integración con «integralo al sistema» sobre el [diseño de Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=210-123). Horarios y calendario está montado para ADMIN en `/workspace`. Los turnos muestran horarios vigentes y programados. La grilla distingue jornadas lectivas, feriados por nombre, fines de semana y días sin clases. El detalle muestra el horario de ingreso de la fecha seleccionada.

Los formularios abren en diálogos centrados. La vista previa del servidor informa el impacto y el check aparece al validar el resultado del commit. Para recuperar respuestas inciertas se conserva la clave y el cuerpo de la operación. El nombre de un año en Administrar años abre su calendario. El catálogo de feriados nacionales cubre 2026 y 2027. Las disposiciones explícitas del colegio tienen prioridad.

- **Prueba previa** `npm.cmd test -- tests/unit/calendar-resolver.test.ts` reprodujo dos fallos por ausencia de feriados de 2027. Pasaron los dos casos de regresión de 2026 y de precedencia escolar.
- **Pruebas enfocadas** `npm.cmd test -- tests/unit/calendar-resolver.test.ts tests/unit/calendar-http.test.ts` pasó los 8 casos. El resolver aporta 2 casos de 2027 y 2 regresiones. El API aporta 4 casos existentes. `npm.cmd run typecheck` pasó y volvió a pasar con el candidato final.
- **Verificación independiente** La revisión de código de S1–S6 dio PASS en la entrada ADMIN, el ámbito de colegio, los contratos y la recuperación del guardado. Se comprobó el diseño por estructura en Figma. No se ejecutaron pruebas de frontend ni inspección en navegador.
- **Reversión** La unidad reúne la pantalla React, la entrada de Administración y el catálogo 2027 con sus pruebas. El backend de preview y commit, sus rutas y los datos existentes se conservan.

Risk: items 2, 3, 4 (ámbito y autenticación, contratos de calendario y reintentos de guardado).
