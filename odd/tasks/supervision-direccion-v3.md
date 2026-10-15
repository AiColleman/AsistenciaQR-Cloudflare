# Tareas de Supervisión y Dirección v3 — Sistema de Asistencia Escolar

**Feature:** Supervisión y Dirección v3 (`supervision-direccion-v3`)  
**Fecha de inicio:** 2026-10-14  
**Estado general:** IN_PROGRESS (3/5 tareas completadas)  
**Modo TDD:** ON (Vitest + PostgreSQL 18.6 real; reporte continuo de 4 métricas)  
**Ruta de implementación:** Direct / Organic Driven Development  

## Objetivo
Implementar el subsistema de supervisión directiva y acompañamiento tutorial de Asistencia Escolar v3, garantizando monitoreo integral e independiente de puerta y aula en tiempo real, detección de secciones incompletas o pendientes sin inferencias destructivas, detalle de doble control por alumno para tutores asignados sin facultades de alteración de puerta, detección idempotente de discrepancias internas con lenguaje estrictamente neutral (no acusatorio), flujo de asignación, investigación y resolución de discrepancias vinculado a correcciones auditadas, y trazabilidad inmutable del historial de responsables de cada sesión escolar.

## Restricciones y Reglas No Negociables
- **Independencia absoluta de puerta y aula:** La supervisión compara ambos controles de forma descriptiva; jamás fabrica el registro del otro ni deduce ausencias automáticas de puerta hacia el aula ni viceversa.
- **Autorización y alcance por rol:**
  - `ADMIN`: Acceso global a todas las secciones, jornadas y registros del colegio.
  - `TUTOR`: Acceso restringido exclusivamente a las secciones donde cuenta con asignación activa vigente (`role_type = 'TUTOR'`, `status = 'ACTIVE'`).
  - La asignación revocada elimina el acceso de inmediato incluso si la sesión web permanece abierta.
- **Tutor no edita puerta:** El tutor tiene visibilidad del ingreso de sus alumnos por puerta para acompañamiento, pero no posee permisos de operador de puerta (`gate.scan`) ni puede registrar o alterar ingresos generales.
- **Sesión no cerrada = PENDING:** Una sesión en estado `PLANNED` o `OPEN` o con calidad `REQUIRES_REVIEW` nunca publica ausencias definitivas ni genera falsas discrepancias en los paneles.
- **Error de consulta no es cero ausentes:** Si ocurre un error de consulta o conectividad, el sistema debe propagar el error o indicar estado indeterminado; jamás mostrar "0 ausentes" como resultado válido engañoso.
- **Discrepancia interna con lenguaje neutral:** La diferencia entre puerta y aula (`ENTRY_ABSENT` o `NO_ENTRY_PRESENT`) se registra como revisión interna; prohibido usar terminología disciplinaria o acusatoria (como "fuga", "evasión" o "escapó").
- **Resolución de discrepancia no altera asistencia:** Cerrar o resolver una discrepancia interna no inventa una marcación ni modifica directamente los registros de aula o puerta. Cualquier ajuste en la asistencia exige una corrección formal en `app.corrections`.
- **Identidad histórica inmutable:** En el historial de responsables, cada evento de apertura, registro, transferencia, cierre o reapertura identifica al actor real; los cambios posteriores de nombre, correo o rol no alteran la trazabilidad histórica.
- **Sin datos reales de menores:** Fixtures sintéticos estrictos en pruebas, código y memoria persistente.
- **Avance estrictamente tarea por tarea:** Prohibido agrupar tareas o avanzar en paralelo sin verificación y commit de la tarea previa.

## Lista de Tareas

- [x] **T-SUP-01**: Panel general por contexto (RF-SUP-01)
  - *Alcance:* Implementación de `getSupervision` en `SupervisionService`, DTOs `SupervisionContextFilter`, `SupervisionPanelSummary`, `SectionSupervisionItem`. Filtro multicriterio por jornada escolar (`schoolDay`), nivel, turno y sección. Conteo de avance en puerta e indicadores de aula por estado (`PLANNED`, `OPEN`, `CLOSED`, `REQUIRES_REVIEW`). Identificación de sesiones en curso y docentes responsables. Aislamiento estricto: un error en el conteo no falsea datos como cero ausentes.
  - *Criterio de aceptación:* TC-SUP-01-P (ADMIN detecta pendientes y responsables reales; filtros por fecha/turno/sección; cálculo de coberturas y totales) / TC-SUP-01-N (Error de consulta no muestra cero ausentes como resultado válido; rechazo por rol no autorizado o cuenta inactiva).
  - *Estado:* DONE. Verificado con `tests/integration/supervision-sup-01.test.ts` (10/10 tests al 100% GREEN en 3.51s sobre PostgreSQL 18.6 real). Commit: `badc872`. Evidencia: [control/evidencias/T-SUP-01.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-01.md).

- [x] **T-SUP-02**: Supervisión del tutor y doble control (RF-SUP-02)
  - *Alcance:* Implementación de `getSectionSupervisionDetail` en `SupervisionService`, DTOs `StudentDualControlSchema`, `SectionSupervisionDetailSchema`. Consulta de ambos controles independientes (puerta y aula) por estudiante en la sección asignada. Visibilidad del docente que abrió (`openedByName`) y cerró (`closedByName`) la sesión. Verificación de que el tutor no posee permisos de operador de puerta (`gate.scan`), prohibiendo la edición de ingresos de puerta.
  - *Criterio de aceptación:* TC-SUP-02-P (Tutor consulta ambos controles y cierres de su sección asignada sin poder editar puerta; tutor ve panel acotado a sus secciones) / TC-SUP-02-N (Asignación revocada elimina acceso a secciones de inmediato aunque la sesión web siga abierta; tutor intentando ver sección ajena es rechazado con `ForbiddenError`; sección inexistente produce `NotFoundError`).
  - *Estado:* DONE. Verificado con `tests/integration/supervision-sup-02.test.ts` (6/6 tests al 100% GREEN en 4.63s sobre PostgreSQL 18.6 real). Commit: `00a3192`. Evidencia: [control/evidencias/T-SUP-02.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-02.md).

- [x] **T-SUP-03**: Detección de discrepancias (RF-SUP-03)
  - *Alcance:* Creación de esquema y tabla `app.discrepancies` mediante migración 037 con restricción única `(school_id, student_id, school_day, discrepancy_type)`. Implementación de `detectDiscrepancies` y `listDiscrepancies` en `SupervisionService`, DTOs `DiscrepancyTypeSchema`, `DiscrepancyFilterSchema`, `DiscrepancyItemSchema`, `DiscrepancyPageSchema`. Detección idempotente de diferencias (`ENTRY_ABSENT`, `NO_ENTRY_PRESENT`) evaluando exclusivamente sesiones cerradas (`state = 'CLOSED'`). Formulación de motivos en lenguaje estrictamente neutral ("Revisión interna de diferencia..."), prohibiendo términos disciplinarios ("fuga").
  - *Criterio de aceptación:* TC-SUP-03-P (Aceptación positiva: ENTRY + ABSENT en sesión cerrada genera caso de revisión sin acusar conducta; detección idempotente no duplica registros; tutor solo ve discrepancias de su sección) / TC-SUP-03-N (Invariante obligatorio: aula pendiente OPEN o PLANNED o con calidad REQUIRES_REVIEW no produce falsa discrepancia definitiva; rechazo a roles no autorizados o secciones no asignadas).
  - *Estado:* DONE. Verificado con `tests/integration/supervision-sup-03.test.ts` (7/7 tests al 100% GREEN en 3.71s sobre PostgreSQL 18.6 real). Commit: `402feb2`. Evidencia: [control/evidencias/T-SUP-03.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-03.md).

- [ ] **T-SUP-04**: Gestión de discrepancias (RF-SUP-04)
  - *Alcance:* Implementación de `updateDiscrepancy` en `SupervisionService` y DTOs `UpdateDiscrepancyInputSchema`. Gestión del ciclo de vida de la discrepancia: asignación a responsable de seguimiento (`assignedTo`), transición de estados (`OPEN` -> `INVESTIGATING` -> `RESOLVED` / `DISMISSED`), incorporación de notas de indagación (`notes`), motivo mandatorio de resolución (`reason`), y vinculación opcional a corrección formal (`correctionId` -> `app.corrections`). Control de concurrencia optimista (`expectedVersion`). Invariante normativo: cerrar caso no altera mágicamente ni inventa registros de asistencia de puerta ni de aula.
  - *Criterio de aceptación:* TC-SUP-04-P (Resolución conserva motivo y referencias a correcciones de fuente asociadas; asignación e investigación por tutor de la sección o ADMIN) / TC-SUP-04-N (Cerrar caso no inventa una asistencia faltante ni modifica ambos controles directamente; rechazo de auto-cierre indebido, transiciones inválidas desde estados terminales o acceso a secciones ajenas con ForbiddenError).
  - *Estado:* PENDING.

- [ ] **T-SUP-05**: Historial de responsables (RF-SUP-05)
  - *Alcance:* Implementación de `getSessionHistory` en `SupervisionService` y DTOs de trazabilidad de sesión. Reconstrucción cronológica y unificada de la vida de la sesión escolar: apertura de sesión (`OPENED`), registros de presencia ordinarios y manuales, transferencias y tomas de control de titularidad (`TRANSFERRED`, `TAKEN_OVER`), cierres y previsualizaciones de cierre (`CLOSED`), reaperturas administrativas (`REOPENED`), y correcciones de asistencia asociadas (`CORRECTED`). Identificación inmutable del actor histórico (`actor_id`, nombre y rol en el momento de la acción) garantizando que cambios posteriores en la cuenta no adulteren la verdad histórica.
  - *Criterio de aceptación:* TC-SUP-05-P (Se identifica dueño real, titular de cada tramo y autor de cada cambio cronológico con nombres y roles históricos verificables) / TC-SUP-05-N (Cambio de nombre/rol actual no elimina ni altera la identidad histórica de los responsables; rechazo de consulta a usuarios no autorizados).
  - *Estado:* PENDING.

## Progreso y Cierre
- 2026-10-14: Creación de documento de tracking ODD para Bloque 09 Supervisión y Dirección (5 tareas) e inicio bajo ciclo TDD estricto.
- 2026-10-14: **T-SUP-01 completada exitosamente.** DTOs de panel general creados en `src/server/contracts/dtos/supervision.ts`, método `getSupervision` implementado en `SupervisionService`, 10/10 pruebas de integración pasando en `tests/integration/supervision-sup-01.test.ts` (100% GREEN en 3.51s). Cumplidos S1-S3 y RF-SUP-01. Commit: `badc872`. Evidencia en `control/evidencias/T-SUP-01.md`.
- 2026-10-14: **T-SUP-02 completada exitosamente bajo ciclo TDD.** Fase RED observada con fallos reales por método inexistente. Fase GREEN: DTOs `StudentDualControlSchema` y `SectionSupervisionDetailSchema`, implementación de `getSectionSupervisionDetail` con control de vigencia de asignación de tutor y prohibición de edición de puerta. 6/6 pruebas de integración pasando en `tests/integration/supervision-sup-02.test.ts` (100% GREEN en 4.63s). Cumplidos S4-S6 y RF-SUP-02. Commit: `00a3192`. Evidencia en `control/evidencias/T-SUP-02.md`.
- 2026-10-14: **T-SUP-03 completada exitosamente bajo ciclo TDD.** Fase RED observada por métodos de discrepancias ausentes. Fase GREEN: migración 037 aplicada (`app.discrepancies`), DTOs Zod y métodos `detectDiscrepancies` y `listDiscrepancies` en `SupervisionService` con lenguaje neutral no acusatorio, evaluación exclusiva de aulas cerradas y manejo de idempotencia. 7/7 pruebas de integración pasando en `tests/integration/supervision-sup-03.test.ts` (100% GREEN en 3.71s). Cumplidos S7-S9 y RF-SUP-03. Commit: `402feb2`. Evidencia en `control/evidencias/T-SUP-03.md`.
