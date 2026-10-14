# Evidencia de Implementación: T-CLA-12 (RF-CLA-12)

## Datos de la Tarea
- **ID:** T-CLA-12
- **Requisito:** RF-CLA-12 (Reapertura administrativa)
- **Operaciones:** `previewClassReopen` (`POST /class/sessions/{id}/reopen-preview`), `reopenClassSession` (`POST /class/sessions/{id}/reopen`)
- **Contratos:** DTOs `ReopenPreviewInput`, `ReopenPreview`, `ReopenInput` (`src/server/contracts/dtos/classroom.ts`), evento normativo outbox `ClassroomSessionReopened.v1` (`contracts/eventos.schema.json`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Migración 035 (`app.reopen_previews` y `closure_history`):**
   - Agregada columna `closure_history JSONB NOT NULL DEFAULT '[]'::jsonb` en `app.class_sessions` para preservar el historial auditable de cierres y reaperturas a lo largo de ciclos sucesivos.
   - Creada tabla `app.reopen_previews` con control transaccional de impacto: `session_id`, `session_version`, `new_owner_id`, `reason`, `return_to_pending`, `preserved_record_ids`, `created_by`, `created_at`, `expires_at`, `consumed_at`, `state` (`PENDING`, `CONSUMED`, `EXPIRED`, `CANCELLED`).
   - TTL estricto de 60 segundos con invalidación automática tras expiración.

2. **Previsualización de Impacto (`previewClassReopen`):**
   - Exclusivo para usuarios con rol `ADMIN` (`ADMIN_MFA`). Rechazo a docentes y apoderados con `ForbiddenError`.
   - Requiere sesión en estado `CLOSED`. Rechaza con `ConflictError` (`SESSION_NOT_CLOSED`) si la sesión está abierta o planificada.
   - Concurrencia optimista sobre la sesión (`session.version === input.expectedVersion`).
   - Valida elegibilidad del nuevo responsable asignado (`newOwnerId`), exigiendo rol activo `TEACHER` o `ADMIN` en la institución (`ValidationError` si se asigna un apoderado o usuario ajeno).
   - Identifica con precisión los alumnos que volverán a `PENDING`: aquellos cuya ausencia fue generada automáticamente por el cierre (`method = 'SYSTEM_CLOSURE'`), devolviéndolos como `returnToPending: StudentMini[]`.
   - Preserva los registros confirmados de presencia ordinaria (`method <> 'SYSTEM_CLOSURE'`, como `QR` o `MANUAL`) y correcciones aprobadas, recopilando sus IDs en `preservedRecordIds`.

3. **Ejecución Atómica de Reapertura (`reopenClassSession`):**
   - Exclusivo para `ADMIN` (`ADMIN_MFA`).
   - Valida concordancia de versión optimista y vigencia de la vista previa (`state === 'PENDING'`, no expirada).
   - Reabre ausencias automáticas: invalida de forma auditada los registros de ausencia generados por cierre (`status = 'INVALIDATED'`, `presence = 'INVALIDATED'`), liberando el índice parcial de unicidad y retornando los alumnos a estado `PENDING` en la nómina.
   - Preserva íntegramente los registros ordinarios confirmados (`PRESENT`, `EXEMPT`).
   - Cancela previews de cierre (`close_previews`) previas de la sesión.
   - Transiciona la sesión de `CLOSED` a `OPEN`, asigna nuevo dueño (`owner_id`), incrementa `ownership_version` e incrementa `closure_cycle` (ciclo 1 -> ciclo 2).
   - Establece `quality_status = 'REQUIRES_REVIEW'` indicando calidad en revisión hasta el próximo recierre.
   - Registra la entrada del ciclo en `closure_history` preservando los datos de los cierres previos (`cycle`, `closedBy`, `closedAt`, `reopenedBy`, `reopenedAt`, `reason`, `reopenPreviewId`).
   - Emite evento normativo en outbox transaccional: `ClassroomSessionReopened.v1` con payload `{ sessionId, schoolDay, closureCycle }`.
   - Registra auditoría inmutable append-only `CLASSROOM_SESSION_REOPENED`.
   - Soporte idempotente con `Idempotency-Key` y replay exacto.

4. **Invariantes Negativos Obligatorios (`TC-CLA-12-N`):**
   - Docente o tutor ordinario no puede reabrir ni previsualizar reaperturas (`ForbiddenError`).
   - No es posible reabrir sesiones que no se encuentren cerradas (`ConflictError`).
   - Expiración estricta de vista previa tras 60 segundos (`PreviewExpiredError`), marcando `state = 'EXPIRED'`.
   - Rechazo por desfasaje de versión optimista (`ConflictError: VERSION_CONFLICT`).
   - Asignación de titular restringida a docentes o administradores elegibles (`ValidationError`).

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/classroom-cla-12.test.ts`
- **Resultados:** 8 tests ejecutados, 8 exitosos (100% GREEN) en 3.58s sobre PostgreSQL real:
  - `TC-CLA-12-P`: Previsualización de impacto con identificación de ausencias a revertir y presentes a preservar.
  - `TC-CLA-12-P`: Ejecución atómica de reapertura con transición `CLOSED` -> `OPEN`, calidad `REQUIRES_REVIEW`, reversion de ausencias automáticas a `PENDING`, incremento de ciclo, outbox `ClassroomSessionReopened.v1` y auditoría inmutable.
  - `TC-CLA-12-P`: Soporte de `Idempotency-Key` en previsualización y ejecución con replay exacto.
  - `TC-CLA-12-N`: Rechazo a docentes ordinarios y apoderados (`ForbiddenError`).
  - `TC-CLA-12-N`: Rechazo de reapertura sobre sesiones no cerradas (`ConflictError: SESSION_NOT_CLOSED`).
  - `TC-CLA-12-N`: Rechazo de receptor no elegible (`ValidationError`).
  - `TC-CLA-12-N`: Expiración de vista previa tras TTL de 60s (`PreviewExpiredError`).
  - `TC-CLA-12-N`: Rechazo por concurrencia optimista (`ConflictError: VERSION_CONFLICT`).

## Archivos Modificados
- `db/migrations/035_reopen_previews_and_history.sql`: Migración de tabla `app.reopen_previews` y columna `closure_history`.
- `db/migrations/035_reopen_previews_and_history.down.sql`: Migración de reversión.
- `src/server/contracts/dtos/classroom.ts`: DTOs `ReopenPreviewInput`, `ReopenPreview`, `ReopenInput` y campos `closureCycle`, `closureHistory`.
- `src/server/classroom/classroom_service.ts`: Implementación de `previewClassReopen` y `reopenClassSession`, actualización de `closure_history` en `closeClassSession`, soporte de titulares en `getAuthorizedSectionIds`.
- `tests/integration/classroom-cla-12.test.ts`: Suite de pruebas de integración con PostgreSQL real.
- `control/evidencias/T-CLA-12.md`: Documento de evidencia de ejecución y trazabilidad.
