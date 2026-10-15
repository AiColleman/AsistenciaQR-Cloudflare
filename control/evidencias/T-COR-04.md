# Evidencia de Implementación: T-COR-04 (RF-COR-04)

## Datos de la Tarea
- **ID:** T-COR-04
- **Requisito:** RF-COR-04 (Enmienda de padrón y reconciliación de jornada abierta)
- **Operaciones:** `previewRosterAmendment` (`POST /roster-amendments/preview`), `commitRosterAmendment` (`POST /roster-amendments/commit`)
- **Contratos:** DTOs `PreviewRosterAmendmentInputSchema`, `PreviewRosterAmendmentInput`, `RosterAmendmentPreview`, `CommitRosterAmendmentInputSchema`, `CommitRosterAmendmentInput` (`src/server/contracts/dtos/correction.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Previsualización de Enmienda de Padrón (`previewRosterAmendment`):**
   - Reservado exclusivamente al rol `ADMIN` (`ADMIN_SYSTEM_ONLY`).
   - Comprueba la existencia y validez de la sesión de aula (`app.class_sessions`).
   - Valida concurrencia optimista contra `expectedVersion` de la sesión.
   - Detecta y previsualiza de forma no destructiva:
     - Alumnos a agregar (`addStudentIds`): matriculados en la sección pero ausentes en el padrón fijado (`app.class_roster`).
     - Alumnos a remover (`removeStudentIds`): presentes en el padrón fijado pero ya no matriculados.
     - Registros de asistencia activos afectados que serán invalidados (`affectedResultIds` / `invalidatedResultIds`).
   - Persiste la vista previa en `app.roster_amendment_previews` en estado `PENDING` con TTL de 60 segundos.
   - Soporte para `Idempotency-Key` en `app.idempotency_records`.

2. **Reconciliación y Confirmación de Enmienda (`commitRosterAmendment`):**
   - Transaccionalidad atómica (`BEGIN ... COMMIT`) con bloqueo pesimista `SELECT FOR UPDATE` sobre la sesión de aula.
   - Valida que la vista previa exista, pertenezca a la sesión y colegio, no haya expirado (`PREVIEW_EXPIRED`) y no haya sido consumida previamente (`PREVIEW_ALREADY_CONSUMED`).
   - Valida concurrencia optimista (`expectedVersion`).
   - **Remociones:**
     - Elimina del padrón esperado de la sesión (`app.class_roster`).
     - Invalida los resultados de asistencia activos de los alumnos removidos (`status = 'INVALIDATED'`, `presence = 'INVALIDATED'`) anexando el motivo de la enmienda en la observación sin borrar historial.
   - **Adiciones:**
     - Inserta en `app.class_roster` con snapshot de matrícula enriquecido (`amended = true`).
     - Si la sesión se encuentra en estado `CLOSED`, añade el resultado de asistencia con historia explícita de quién corrigió y por qué (`time_source = 'DECLARED_CORRECTION'`, `method = 'MANUAL'`).
   - Marca la vista previa como `CONSUMED`.
   - Incrementa atómicamente `version` y `roster_version` en `app.class_sessions`.
   - Registra auditoría inmutable append-only `ROSTER_AMENDMENT_COMMITTED` en `app.audit_events`.
   - Emite evento normativo outbox `ClassroomRosterAmended.v1` en `app.outbox_events`.
   - Soporte para `Idempotency-Key` devolviendo la sesión actualizada de forma determinista.

3. **Invariantes Críticos de Aceptación Normativa:**
   - **Aceptación positiva:** "Alta omitida se añade con historia de quién corrigió y por qué."
     - Verificado en sesión cerrada: el estudiante omitido en el padrón original es incorporado y su resultado de asistencia registra el actor administrador y el motivo formal.
   - **Negativo / fallo obligatorio:** "Reimportación no sustituye silenciosamente padrón/cierres ni duplica alumno en dos aulas."
     - Verificado: si algún estudiante a agregar ya cuenta con un resultado de asistencia activo en otra aula en el mismo día lectivo (`school_day`), la operación es rechazada con `ConflictError` (`DUPLICATE_CLASS_ATTENDANCE`).
   - **Autorización estricta:** Docente ordinario o tutor intentando previsualizar o aplicar enmiendas es rechazado con `ForbiddenError`.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/correction-cor-04.test.ts`
- **Resultados:** 12 tests ejecutados, 12 exitosos (100% GREEN) en 6.99s sobre PostgreSQL 18.6 real:
  - `TC-COR-04-P`: Generación de preview identificando añadidos, removidos y registros afectados.
  - `TC-COR-04-P`: Aplicación de enmienda en sesión abierta: añade alumno a padrón, remueve alumno e invalida su resultado.
  - `TC-COR-04-P`: Aceptación positiva: Alta omitida en sesión CERRADA se añade con historia de quién corrigió y por qué.
  - `TC-COR-04-P`: Soporte para replay idempotente en preview y commit con `Idempotency-Key`.
  - `TC-COR-04-P`: Disponibilidad idéntica desde `ClassroomService` y `CorrectionService`.
  - `TC-COR-04-N`: Rechazo de llamada por no administrador (`TEACHER`) con `ForbiddenError`.
  - `TC-COR-04-N`: Rechazo de preview con `expectedVersion` desactualizada (`VERSION_CONFLICT`).
  - `TC-COR-04-N`: Rechazo de commit con `expectedVersion` desactualizada (`VERSION_CONFLICT`).
  - `TC-COR-04-N`: Negativo obligatorio: Rechazo con `ConflictError` (`DUPLICATE_CLASS_ATTENDANCE`) si el alumno ya tiene asistencia en otra aula el mismo día.
  - `TC-COR-04-N`: Rechazo de commit de preview ya consumido (`PREVIEW_ALREADY_CONSUMED`).
  - `TC-COR-04-N`: Rechazo de commit de preview expirado (`PREVIEW_EXPIRED`).
  - `TC-COR-04-N`: Rechazo de sesión o preview inexistente con `NotFoundError`.

## Trazabilidad y Archivos Modificados
- `db/migrations/036_roster_amendment_previews.sql`: Esquema DDL para `app.roster_amendment_previews` e índices.
- `db/migrations/036_roster_amendment_previews.down.sql`: Reversión limpia ensayada.
- `src/server/contracts/dtos/correction.ts`: DTOs normativos Zod `.strict()` para preview y commit de enmienda.
- `src/server/corrections/correction_service.ts`: Métodos `previewRosterAmendment` y `commitRosterAmendment`.
- `src/server/classroom/classroom_service.ts`: Métodos delegados homónimos.
- `tests/integration/correction-cor-04.test.ts`: 12 pruebas de integración exhaustivas.
