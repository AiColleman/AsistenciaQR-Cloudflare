# T-UX-26-I · Integración de Portal familiar (ST-26)

- **Fecha:** 2026-11-26
- **Estado:** DONE
- **Alcance:** Pantalla 6 de 6 de Fase 1 consolidada (`DEC-20` / `ADR-17`) bajo modalidad de solo lectura (`DEC-23` / `ADR-20`).
- **Dependencias:** `T-UX-26-D` aprobada y cerrada (`e82ac2f`), `T-UX-23-I` (`38d769a`), `T-POR-01..04`.
- **Aprobación usada:** Aprobación explícita de la Revisión 04 y los 3 ajustes prácticos de integración el 2026-11-26 («entonces adelnte»). Cierre directo en `DONE` según instrucción del propietario del 2026-11-24 tras superar pruebas enfocadas de backend, `typecheck` y verificación independiente de seguridad (`PASS`).

## Comportamiento entregado

1. **Contratos y servicio de dominio (`src/server/contracts/dtos/portal.ts`, `src/server/families/family_portal_service.ts`):**
   - `getFamilyProfile`: revalida escuela activa, cuenta activa, rol `GUARDIAN` vigente en la fecha local del colegio y perfil de apoderado activo; devuelve datos de contacto reales (correo, celular, indicador de contacto principal), configuración de canales (`gateEnabled`, `classEnabled`) y estudiantes vinculados vigentes.
   - `getFamilyOverview`: valida `CURRENT_GUARDIAN_LINK` antes de consultar al estudiante (cero oráculo de existencia IDOR), preserva secciones históricas (`ACTIVE` + `TRANSFERRED`), aplica `calendar_overrides` estrictamente por alcance (`SCHOOL` / `LEVEL` / `SHIFT` / `SECTION`) y `academic_year_id`, clasifica `MAKEUP_DAY` como lectivo `REGULAR`, respeta los interruptores independientes de Puerta y Aula, nunca infiere faltas en sesiones abiertas/no iniciadas, entrega notas públicas saneadas de correcciones/justificaciones aprobadas sin filtrar notas internas ni personal, calcula resumen numérico dinámico por mes, lista meses reales del año escolar y genera hitos reales.
2. **Frontera HTTP de solo lectura (`src/server/families/family_portal_http.ts`, `src/app/api/v1/portal/profile/route.ts`, `src/app/api/v1/portal/students/[id]/overview/route.ts`):**
   - `GET /api/v1/portal/profile` y `GET /api/v1/portal/students/[id]/overview` usando `sessionToken` + `AuthService.getMe` con `configuredSecret()` (fail-closed en producción), validación MFA, rechazo de parámetros duplicados (`422`), encabezados defensivos (`Cache-Control: private, no-store`, `Vary: Cookie`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `x-correlation-id`) y saneamiento de errores 500.
3. **Interfaz integrada en `/workspace` (`public/workspace/portal.css`, `public/workspace/portal.js`, `public/workspace/workspace.js`, `public/workspace/index.html`):**
   - Barra lateral institucional con 4 vistas (`Hoy`, `Calendario` con insignia de listas pendientes, `Historial`, `Mis datos`) y bloque de sesión + botón **Cerrar sesión** al pie de la barra para `GUARDIAN`.
   - Selector de hijos en un toque, tablero de la jornada con tira semanal interactiva y últimos registros, resumen numérico dinámico del mes, calendario 56/44 con marcas `P`/`A`, feriados reales y ficha del día conectada, explorador temporal por meses reales del año escolar con filtros e hitos, y vista `Mis datos` en solo lectura fiel al backend.
   - Todo contenido dinámico escapado vía `escapeHtml()`, sin `localStorage`/`sessionStorage`/`document.cookie`, y protección anti-carrera (`loadSeq` + `AbortController`).

## Verificaciones ejecutadas

### Pruebas nuevas (casos distintos: 8)
- `tests/unit/portal-http.test.ts`: **4/4 PASS** (sesión/MFA, validación UUID/mes/duplicados `422`, delegación y encabezados defensivos, `403` y saneamiento `500`).
- `tests/integration/portal-st26.test.ts` (PostgreSQL real): **4/4 PASS** (perfil real y rechazo de roles no apoderados, defensa IDOR/revocación sin oráculo, sección histórica + feriados + aislamiento de `calendar_overrides` por sección + `MAKEUP_DAY` + notas públicas saneadas sin fuga de motivos internos + no inferencia en lista abierta + resumen mensual + meses dinámicos, interruptores independientes Solo Puerta y Solo Aula).

### Regresiones de backend
- `tests/integration/portal-por-02.test.ts`, `portal-por-03.test.ts`, `portal-por-04.test.ts`: **28/28 PASS** (sin cambios en métodos previos `T-POR-01..04`).
- Nota observada en `tests/integration/portal-por-01.test.ts`: falló en su `beforeEach` por restricción `uq_academic_years_school_name` sobre un residuo previo en `schoolId ...0101` ajeno a los cambios de `T-UX-26-I` (el diff en `family_portal_service.ts` son únicamente adiciones).

### Reejecuciones justificadas
1. Tras corregir el nombre de cookie (`school_session`), código `422` de `ValidationError`, esquema de fixture en `portal-st26.test.ts` y `getAuth().getMe(token)` en `family_portal_http.ts`: `portal-http.test.ts` 4/4 PASS, `portal-st26.test.ts` 4/4 PASS, `npm run typecheck` (0 errores).
2. Tras remediar los hallazgos de la verificación independiente Pass 1 (`configuredSecret()`, alcance de `calendar_overrides` + `MAKEUP_DAY`, pistas `REQUIRES_REVIEW`/`EXEMPT`, mensaje genérico `403`): `portal-http.test.ts` 4/4 PASS, `portal-st26.test.ts` 4/4 PASS, `npm run typecheck` (0 errores), `node --check public/workspace/portal.js` y `public/workspace/workspace.js` (exit 0).

### Verificación independiente de seguridad (`verify`, subagente `research`)
- **Pass 1:** `FAIL` — detectó 1 hallazgo `HIGH` (`configuredSecret()` omitido en `family_portal_http.ts`), 1 `MEDIUM` (`calendar_overrides` sin filtro `scope_type`/`scope_id`/`academic_year_id` y `MAKEUP_DAY` clasificado como `RECESS`) y 2 `LOW` (pistas de `REQUIRES_REVIEW`/`EXEMPT` en ficha del día y doble `.parse()` + distinción mínima de mensaje en escuela inactiva).
- **Pass 2:** **`PASS`** — los 4 hallazgos confirmados como resueltos sin regresiones; veredicto **`PASS`** en `S1`–`S9`.

### Alcance excluido por instrucción del propietario
- Sin pruebas de frontend, sin pruebas manuales de teclado y sin inspección visual automática (instrucciones del propietario del 2026-11-23 y 2026-11-24).

## Pendientes y cierre de bloque Fase 1
- Con `T-UX-26-I` quedan integradas las **6 de 6 pantallas operativas consolidadas de Fase 1 (`DEC-20`)**: `ST-12`, `ST-15`, `ST-08`, `ST-10`, `ST-23` y `ST-26`.
- Siguiente hito acordado con el propietario (2026-11-24): revisión visual integral y mejoras UX de Fase 1 mediante simulación completa con dataset sintético realista.

## E6 · Hoy en React

El propietario aprobó integrar Hoy con «integralo» después de revisar la [propuesta en Figma](../../design/ST-26/revision-05-hoy.md).

- Hoy consulta el perfil del apoderado y la jornada del estudiante autorizado mediante los endpoints existentes. La selección se conserva al pasar por Calendario, Historial y Mis datos. La consulta anterior se cancela al cambiar de estudiante.
- La pantalla toma la hora escolar, los estados independientes de Puerta y Aula, los feriados y la semana de las respuestas del sistema. Los controles institucionales determinan qué filas aparecen. La fecha y el selector abren diálogos centrados con desenfoque.
- La ilustración local `public/portal/calendar-today.svg` coincide con la exportación de Figma `289:171` (246 × 184).

**Verificación**

- Regresión enfocada `npm.cmd test -- tests/integration/portal-st26.test.ts` con PostgreSQL local y datos sintéticos, 4 de 4 casos aprobados. La primera ejecución en el entorno restringido obtuvo `ETIMEDOUT`. La reejecución con acceso al PostgreSQL local pasó.
- `npm.cmd run typecheck -- --incremental false` en el árbol actual, 0 errores. El candidato aislado también pasó con una configuración temporal que excluyó el prototipo histórico `design/ST-04/figma-preview/` por sus dependencias ausentes en la base `5fbe525`. `node --check public/workspace/portal.js` pasó en el candidato.
- Verificación independiente de fuente `PASS` para la integración de Hoy. Se revisaron autorización, cambio de estudiante, cancelación de consultas, controles habilitados y compatibilidad de los componentes compartidos. La comprobación visual corresponde a la simulación integral.

**Punto de continuación** E6 sigue con la revisión de las demás vistas. El cambio local corresponde a Hoy y al puente que conserva el estudiante seleccionado.

## E6 · Calendario en React

El propietario aprobó la [revisión 06 de Calendario](../../design/ST-26/revision-06-calendario.md) con «integralo». La vista usa las consultas existentes de ST-26 para obtener el mes, el estudiante vinculado y la ficha de cada fecha.

- Calendario distingue los días de clase, fines de semana y feriados por nombre. La cuadrícula y la ficha presentan Puerta y Aula por separado, de acuerdo con los controles del colegio y el estado de la jornada.
- El mes y la fecha consultados se conservan al cambiar de vista. El selector centrado mantiene el mes al cambiar de estudiante, y se verifican los ámbitos de escuela, estudiante y mes antes de mostrar la respuesta.
- La hoja con lupa de 246 × 148 (`305:2311`) y el icono de estudiante de 21 × 21 (`309:2531`) coinciden con las exportaciones de Figma. La leyenda conserva el resaltado por estado y la ficha muestra las notas públicas disponibles.

**Verificación**

- `npm.cmd test -- tests/integration/portal-st26.test.ts` con PostgreSQL local y datos sintéticos, 4 de 4 casos aprobados.
- `npm.cmd run typecheck -- --incremental false` en el árbol actual, 0 errores. El candidato aislado pasó con una configuración temporal que excluyó el prototipo histórico `design/ST-04/figma-preview/` por dependencias ausentes en la base `c1fb7ef`. `node --check public/workspace/portal.js` pasó.
- Verificación independiente de fuente `PASS` para Calendario. Se comprobó el alcance de las consultas, la navegación entre vistas, los controles habilitados y la conservación de Hoy al extraer las piezas compartidas. La comprobación visual corresponde a la simulación integral.

**Punto de continuación** E6 sigue con Historial y Mis datos.

## E6 · Historial en React

El propietario aprobó la [revisión 07](../../design/ST-26/revision-07-historial.md) con «integralo».

- El desplegable usa los meses disponibles del estudiante vinculado. Conserva el mes al cambiar de estudiante cuando está disponible y vuelve al mes actual del colegio cuando corresponde.
- Los totales de Puerta y Aula resaltan las fechas según los mismos estados y restricciones del cálculo mensual. Cualquier fecha del mes abre su ficha centrada con las notas públicas que correspondan.
- Las horas se presentan por separado con segundos y zona horaria escolar, desde `gate.recordedAt` y `classroom.recordedAt`. Los días sin horario mantienen el estado correspondiente. La carpeta local de 236 × 148 coincide con la exportación de Figma `316:166`.

**Verificación**

- `npm.cmd test -- tests/integration/portal-st26.test.ts` con PostgreSQL local y datos sintéticos, 4 de 4 casos aprobados.
- `npm.cmd run typecheck -- --incremental false` en el árbol actual, 0 errores. El candidato aislado pasó con una configuración temporal que excluyó el prototipo histórico `design/ST-04/figma-preview/` por sus dependencias ausentes en la base `d8de711`. `node --check public/workspace/portal.js` pasó.
- Verificación independiente de fuente `PASS`. Se revisaron el ámbito de las consultas, la correspondencia de los filtros, las horas exactas, el comportamiento de Hoy y Calendario y el puente de Mis datos. La comprobación visual corresponde a la simulación integral.

**Punto de continuación** E6 sigue con Mis datos.

## E6 · Mis datos en React

El propietario aprobó la [revisión 08](../../design/ST-26/revision-08-mis-datos.md) con «integralo».

- Mis datos carga el perfil del apoderado en el colegio activo. Muestra sus datos de contacto, el contacto del colegio y los estudiantes con vínculo vigente. Los datos ausentes se indican en la misma tarjeta y el estado sin vínculos orienta a consultar con el colegio.
- «Ver su jornada» selecciona el estudiante de la fila y abre Hoy. Se verificó la conservación del mes y la fecha al cambiar de vista.
- Los SVG locales coinciden con las exportaciones aprobadas de la libreta de 236 × 148 y del icono de persona de 18 × 18. El marco y la navegación corresponden al portal familiar existente.

**Verificación**

- Regresión de backend existente `npm.cmd test -- tests/integration/portal-st26.test.ts` con datos sintéticos y PostgreSQL local. Pasaron 4 de 4 casos en una ejecución. No se agregaron pruebas de backend porque sus contratos se conservan.
- Tipado del árbol actual y del candidato aislado `PASS`. El candidato usó una configuración temporal que excluyó el prototipo histórico `design/ST-04/figma-preview/` por dependencias ausentes en la base `60d80de`.
- Verificación independiente de fuente `PASS` sobre el candidato aislado. Se comprobó el ámbito de la consulta, la navegación por vínculo, el manejo de acceso vencido o prohibido, la cancelación de lecturas y la compatibilidad del perfil compartido con Hoy, Calendario e Historial. Se compararon los seis archivos del candidato con el árbol actual.

**Punto de continuación** Las cuatro vistas de ST-26 están integradas. La comprobación visual queda para la simulación integral con datos sintéticos.
