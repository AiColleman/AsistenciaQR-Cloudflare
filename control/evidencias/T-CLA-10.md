# Evidencia de Implementación: T-CLA-10 (RF-CLA-10)

## Datos de la Tarea
- **ID:** T-CLA-10
- **Requisito:** RF-CLA-10 (Transferencia y toma de control)
- **Operaciones:** `requestTransfer` (`POST /class/sessions/{id}/transfers`), `acceptTransfer` (`POST /class/transfers/{id}/accept`), `takeOverSession` (`POST /class/sessions/{id}/takeover`), `cancelTransfer` (`POST /class/transfers/{id}/cancel`)
- **Contratos:** DTOs `TransferInput`, `TransferView`, `SessionStartInput`, `VersionedReason`
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Migración 034 (`app.session_transfers`):**
   - Tabla `app.session_transfers` con trazabilidad completa de transferencias de aula: `session_id`, `from_account_id`, `to_account_id`, `state` (`PENDING`, `ACCEPTED`, `CANCELLED`), `reason`, `cancellation_reason`, `created_by`, `accepted_at`, `cancelled_at`, versión y timestamps auditados.
   - Restricción de cuentas distintas (`from_account_id <> to_account_id`).
2. **Propuesta de Transferencia (`requestTransfer`):**
   - Requiere sesión en estado `OPEN`.
   - Autorización estricta: solo el titular actual de la sesión o usuarios con rol `ADMIN` pueden solicitarla (`ForbiddenError` en caso contrario).
   - Concurrencia optimista sobre la sesión (`session.version === input.expectedVersion`).
   - Validación de receptor elegible: debe ser un usuario activo con rol `TEACHER` o `ADMIN` en la misma escuela (`ValidationError`).
   - Rechazo de transferencia al titular actual (`ValidationError`).
   - Restricción de unicidad de proceso: rechaza con `ConflictError` (`TRANSFER_ALREADY_PENDING`) si ya existe una propuesta de transferencia en estado `PENDING`.
   - Inserta registro en `app.session_transfers` con estado `PENDING` y emite auditoría `CLASSROOM_TRANSFER_REQUESTED`.
3. **Aceptación de Transferencia (`acceptTransfer`):**
   - Requiere transferencia en estado `PENDING` y sesión `OPEN`.
   - Autorización: solo el receptor designado (`to_account_id`) o un `ADMIN` pueden aceptar (`ForbiddenError`).
   - Concurrencia optimista sobre la sesión (`session.version === input.expectedVersion`).
   - Actualización atómica en transacción serializada:
     - Asigna nuevo titular: `owner_id = to_account_id`.
     - Incrementa `ownership_version = ownership_version + 1` y versión de sesión.
     - Marca la transferencia como `ACCEPTED` con `accepted_at = now`.
     - Invalida y cancela inmediatamente todos los `scan_previews` en estado `PENDING` (`state = 'CANCELLED'`).
     - Invalida y cancela los `close_previews` en estado `PENDING`.
     - Desactiva todos los contextos de escaneo del titular anterior (`active = false, ended_at = now`).
   - Auditoría append-only `CLASSROOM_SESSION_TRANSFERRED` registrando responsable anterior y nuevo.
4. **Mandato TC-CLA-10-N (Restricción del Dueño Anterior):**
   - El dueño anterior no puede confirmar con ningún preview generado antes de la transferencia (rechazo por `CANCELLED` y por no ser el titular vigente).
   - El dueño anterior no puede abrir ni utilizar contextos de escaneo para generar nuevos registros (`ForbiddenError: El operador ya no es el propietario actual de la sesión de aula`).
5. **Toma de Control Administrativa Directa (`takeOverSession`):**
   - Exclusivo para rol `ADMIN` con motivo obligatorio (`input.reason`).
   - Transfiere la titularidad inmediatamente sin requerir propuesta ni aceptación previa.
   - Cancela transferencias previas pendientes.
   - Invalida contextos y previews del titular anterior, incrementa `ownership_version` e inserta auditoría `CLASSROOM_SESSION_TAKEOVER`.
6. **Cancelación de Transferencia (`cancelTransfer`):**
   - Permite al solicitante, al receptor o a un `ADMIN` cancelar una propuesta `PENDING` con motivo auditado (`VersionedReason`).
   - Actualiza estado a `CANCELLED` impidiendo su aceptación posterior.
7. **Idempotencia:**
   - Soporte total de `Idempotency-Key` en `requestTransfer`, `acceptTransfer`, `takeOverSession` y `cancelTransfer` mediante `OperationService`.

## Verificación y Pruebas
- Suite: `tests/integration/classroom-cla-10.test.ts`
- Resultado: **12/12 tests pasando (100% GREEN) en ~10.6s**
- Escenarios cubiertos:
  - `TC-CLA-10-P`:
    - Propuesta y aceptación exitosa entre docentes elegibles, incrementando `ownership_version`.
    - Invalidación de previews y contextos de escaneo del dueño anterior tras la transferencia, impidiéndole confirmar.
    - Toma de control administrativa directa (`takeOverSession`) con motivo obligatorio.
    - Cancelación de propuesta pendiente (`cancelTransfer`) antes de ser aceptada.
    - Soporte de `Idempotency-Key` con replay exacto y detección de conflicto ante cambio de payload.
  - `TC-CLA-10-N`:
    - Rechazo si el actor no es el titular ni admin (`ForbiddenError`).
    - Rechazo de transferencia al titular actual (`ValidationError`).
    - Rechazo de transferencia a usuario no elegible como un apoderado (`ValidationError`).
    - Rechazo ante desfasaje de versión optimista (`VERSION_CONFLICT`).
    - Rechazo de segunda transferencia si ya existe una pendiente (`TRANSFER_ALREADY_PENDING`).
    - Rechazo si el actor que intenta aceptar no es el receptor asignado ni admin (`ForbiddenError`).
    - Rechazo de toma de control si el actor no tiene rol `ADMIN` (`ForbiddenError`).
- Regresión cruzada rápida: `tests/integration/classroom-cla-09.test.ts` (9/9 tests pasando al 100% en ~6.7s).
