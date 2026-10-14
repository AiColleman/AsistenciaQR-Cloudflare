# Evidencia de Implementación: T-CLA-11 (RF-CLA-11)

## Datos de la Tarea
- **ID:** T-CLA-11
- **Requisito:** RF-CLA-11 (Recuperación de sesión incompleta)
- **Operaciones:** `auditIncompleteSessions`, `runInternalJob` (`POST /internal/jobs/{jobName}`)
- **Contratos:** DTO `Job` (`src/server/contracts/dtos/common.ts`), `ClassSessionView` (`qualityStatus: 'NORMAL' | 'REQUIRES_REVIEW'`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Recuperación tras Pérdida de Conexión (`TC-CLA-11-P`):**
   - Resistencia a interrupciones y reinicios: el estado de asistencia es persistido de manera transaccional e inmutable por cada confirmación individual.
   - Tras desconexión del cliente u operario de aula, la sesión continúa en estado `OPEN` y `quality_status = 'NORMAL'`.
   - Al reconectar y consultar `getClassSession`, `getClassResults` y `getClassRoster`, el cliente retoma la nómina completa con todos los alumnos ya confirmados (`PRESENT`), sin pérdida de datos ni duplicación.
   - El docente continúa el registro ordinario (manual o QR) de los alumnos restantes en estado `PENDING` sin fricción.

2. **Auditoría e Inspección de Sesiones Históricas Incompletas (`auditIncompleteSessions`):**
   - Inspecciona sesiones de jornadas escolares pasadas (`school_day < todaySchoolDay()`) que quedaron en estado `PLANNED` (no iniciadas) o `OPEN` (abandonadas sin cierre).
   - Actualiza de forma atómica su estado de calidad: `quality_status = 'REQUIRES_REVIEW'`, incrementando la versión de la sesión.
   - Emite evento de auditoría append-only `CLASSROOM_SESSION_FLAGGED_INCOMPLETE` con detalles de la sesión, sección y estado.
   - Las sesiones cerradas oportunamente (`CLOSED`) o las sesiones de la jornada escolar actual (`school_day = todaySchoolDay()`) permanecen intactas en `quality_status = 'NORMAL'`.

3. **Ejecución vía Job Interno (`runInternalJob('class-pending-check')`):**
   - Incorporado en allowlist de jobs permitidos: `['class-pending-check', 'gate-closure', 'sync-outbox']`.
   - Control de acceso RBAC estricto: solo usuarios con rol vigente `ADMIN` o servicios autorizados pueden ejecutar trabajos internos (`ForbiddenError` en caso de docentes o apoderados).
   - Rechazo de jobs no reconocidos con `NotFoundError`.
   - Registro de ciclo de vida del job en `app.job_runs` (`RUNNING` -> `SUCCEEDED` con conteo exacto de sesiones procesadas y totales).

4. **Invariantes Negativos Obligatorios (`TC-CLA-11-N`):**
   - **CERO FALTAS AUTOMÁTICAS:** El job de supervisión nocturna o auditoría NUNCA fabrica ni inserta ausencias (`ABSENT`) en `app.class_results` para sesiones abandonadas o no iniciadas. Los alumnos permanecen como pendientes de resolución administrativa.
   - **NO AUTO-CIERRE:** El job NUNCA fuerza la transición a `CLOSED`. Las sesiones preservan su estado original (`PLANNED` u `OPEN`), permitiendo su posterior inspección o resolución administrativa.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/classroom-cla-11.test.ts`
- **Resultados:** 5 tests ejecutados, 5 exitosos (100% GREEN) en 3.19s sobre PostgreSQL real:
  - `TC-CLA-11-P`: Retoma de registros comprometidos tras pérdida de conexión sin fallos ni duplicaciones.
  - `TC-CLA-11-P`: Inspección y marcado de sesiones históricas `PLANNED`/`OPEN` con `quality_status = REQUIRES_REVIEW` y registro de auditoría.
  - `TC-CLA-11-N`: Verificación de invariante crítico: cero ausencias automáticas insertadas y estados de sesión no alterados a `CLOSED`.
  - `TC-CLA-11-N`: Rechazo de invocación de `runInternalJob` y `auditIncompleteSessions` por roles no autorizados (`TEACHER`, `GUARDIAN`).
  - `TC-CLA-11-N`: Rechazo con `NotFoundError` para nombres de trabajo no permitidos.

## Archivos Modificados
- `src/server/classroom/classroom_service.ts`: Implementación de `assertAdmin`, `auditIncompleteSessions` y `runInternalJob` en el ámbito de aula.
- `src/server/gate/gate_service.ts`: Manejo consistente de `class-pending-check` en `runInternalJob`.
- `tests/integration/classroom-cla-11.test.ts`: Suite de pruebas de integración con PostgreSQL real.
- `control/evidencias/T-CLA-11.md`: Evidencia de ejecución y trazabilidad.
