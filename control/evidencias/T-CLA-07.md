# Evidencia de Implementación: T-CLA-07 (RF-CLA-07)

## Datos de la Tarea
- **ID:** T-CLA-07
- **Requisito:** RF-CLA-07 (Rectificación antes de cierre)
- **Operaciones:** `invalidateOpenResult` (`POST /class/results/{id}/invalidate`), `rectifyClassPresence`
- **Contrato:** DTO `VersionedReasonSchema` -> `Ack` (`{ status: 'OK', resourceId: string, version: number }`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Invalidación de presencia antes del cierre (`invalidateOpenResult` / `rectifyClassPresence`):**
   - Valida que la sesión de aula se encuentre en estado `OPEN` (rechaza con `ConflictError` si está `CLOSED`).
   - Control de concurrencia optimista (`expectedVersion === row.version`), rechazando versiones desfasadas con `ConflictError`.
   - Autorización por rol/objeto: exclusivamente el docente propietario de la sesión (`owner_id === actorId`) o un usuario con rol `ADMIN` pueden anular un registro (rechaza con `ForbiddenError` a docentes ajenos).
   - Validación estricta de motivo obligatorio (min 10 caracteres conforme a `VersionedReasonSchema`, `ValidationError` en caso de incumplimiento).
   - Anulación atómica en base de datos: marca `status = 'INVALIDATED'`, `presence = 'INVALIDATED'`, `observation = reason`, incrementa `version = version + 1` y actualiza `updated_at`.
   - Liberación de unicidad activa: al actualizar a `status = 'INVALIDATED'`, se libera el índice único parcial `idx_class_results_unique_active_session_student` (`WHERE status = 'ACTIVE'`), retornando al alumno al estado `PENDING` en el padrón de la sesión sin borrar el registro original de la base de datos (inmutabilidad y auditoría append-only).
   - Generación de evento inmutable en `app.audit_events` (`CLASSROOM_RESULT_INVALIDATED`) con correlación y detalles del registro previo y posterior.
   - Emisión de evento outbox `ClassroomAttendanceCorrected.v1` (`aggregateType = 'CLASS_RESULT'`) en la misma transacción PostgreSQL.
   - Soporte total de `Idempotency-Key` mediante `OperationService`, con replay exacto y detección de conflicto ante payload alterado (`IdempotencyMismatchError`).

## Verificación y Pruebas
- Suite: `tests/integration/classroom-cla-07.test.ts`
- Resultado: **11/11 tests pasando (100% GREEN) en ~8.3s**
- Escenarios cubiertos:
  - `TC-CLA-07-P`:
    - Invalidación de registro activo en sesión OPEN, incremento de versión y persistencia de motivo.
    - Liberación de índice único activo permitiendo registrar nuevamente al alumno que vuelve a PENDING.
    - Soporte de `Idempotency-Key` con replay exacto y detección de mismatch.
    - Anulación administrativa autorizada por usuario con rol `ADMIN`.
    - Funcionamiento a través del alias `rectifyClassPresence`.
  - `TC-CLA-07-N`:
    - Rechazo de rectificación si sesión está `CLOSED` (`ConflictError`).
    - Rechazo por desfasaje de versión optimista (`ConflictError`).
    - Rechazo si actor no es propietario ni admin (`ForbiddenError`).
    - Rechazo si el registro no existe (`NotFoundError`).
    - Rechazo si el registro ya fue invalidado previamente (`ConflictError`).
    - Rechazo de motivo ausente o menor a 10 caracteres (`ValidationError`).
- Regresión cruzada: `tests/integration/classroom-cla-06.test.ts` (11/11 tests pasando al 100% en ~9.9s).
