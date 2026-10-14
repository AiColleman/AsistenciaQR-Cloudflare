# Evidencia de Implementación — T-GAT-04: Confirmación de ingreso

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-04`
- **Requisito Funcional:** `RF-GAT-04`
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Confirmación Transaccional Atómica y Consumo de Preview (`confirmGate`):**
   - El operador confirma la ficha temporal mediante `confirmGate(previewId)`.
   - Se bloquea en orden estable `FOR UPDATE` el preview; se revalida vigencia del TTL (30s), estado activo de la jornada y del contexto, y se pasa atómicamente el preview a `CONSUMED` fijando `result_id` al registro de ingreso.
   - El ingreso definitivo se persiste en `app.gate_entries` conservando la hora observada original en el servidor (`effective_arrival_at = observed_at`, `time_source = 'SERVER_OBSERVED'`).
2. **Evaluación Autoritativa de Puntualidad:**
   - La puntualidad registrada (`ON_TIME` o `LATE`) se toma de la hora de observación del servidor contrastada con el horario versionado de puerta (`late_from`), nunca del reloj del dispositivo cliente.
3. **Unicidad e Idempotencia Total (Idempotency-Key):**
   - Máximo un ingreso ordinario activo por `(gate_day_id, student_id)` garantizado mediante índice único parcial en PostgreSQL.
   - Reintentos con la misma `Idempotency-Key` devuelven el resultado previamente comprometido sin duplicar ingresos.
   - Reenviar la misma clave con un cuerpo/preview diferente es rechazado de inmediato con `IdempotencyMismatchError`.
4. **Reconciliación de Previews Consumidos:**
   - Si un preview ya fue consumido, la operación reconcilia devolviendo el ingreso existente aun si el TTL ha expirado, garantizando consistencia ante pérdidas de respuesta de red.
5. **Emisión de Eventos Outbox y Auditoría Append-Only:**
   - En la misma transacción del ingreso se emite el evento de dominio `GateEntryConfirmed.v1` validado con `eventos.schema.json` hacia `app.outbox_events`.
   - Se registra el evento de auditoría en `app.audit_events` con correlación y detalles inmutables.
6. **Validaciones de Seguridad y Casos Negativos (TC-GAT-04-N):**
   - Rechazo por preview expirado (`PreviewExpiredError`, 410).
   - Rechazo si la credencial QR fue revocada entre el preview y la confirmación (`ConflictError: QR_REVOKED`, regla crítica TC-QR-03-N / TC-GAT-04-N).
   - Rechazo de confirmación de un preview cancelado previamente (`ConflictError`).
   - Rechazo si el estudiante ya cuenta con un ingreso confirmado en la jornada (`ConflictError: ALREADY_REGISTERED`).
   - Rechazo si el operador no es el propietario del contexto de escaneo (`ForbiddenError`).
   - Rechazo de previews pertenecientes a contextos de aula (`ValidationError`).
7. **Consultas y Paginación:**
   - Implementadas operaciones `listGateEntries` y `getGateEntry` para auditoría y visualización de registros.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-04.test.ts`
- **Casos Probados:**
  - `TC-GAT-04-P`:
    - Confirmar ingreso ordinario, persistir en `gate_entries`, emitir outbox `GateEntryConfirmed.v1` y consumir preview.
    - Registrar puntualidad `LATE` cuando la observación del preview fue en horario de tardanza.
    - Idempotencia total ante reintentos con la misma `Idempotency-Key`.
    - Listar las entradas de la jornada mediante `listGateEntries` y consultar por ID mediante `getGateEntry`.
  - `TC-GAT-04-N`:
    - Rechazar confirmación si el preview ha expirado (TTL > 30s) con `PreviewExpiredError`.
    - Rechazar confirmación si la credencial QR fue revocada entre preview y confirmación (`QR_REVOKED`).
    - Rechazar confirmación de un preview cancelado previamente.
    - Rechazar confirmación si el estudiante ya cuenta con un ingreso confirmado en la jornada (`ALREADY_REGISTERED`).
    - Rechazar confirmación si el operador no es el propietario del contexto de escaneo (`ForbiddenError`).
    - Rechazar con `IdempotencyMismatchError` si se reutiliza la misma clave con diferente `previewId`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 228
- **Pruebas nuevas:** 10
- **Total acumulado:** 238
- **Archivos de pruebas pasando:** 28 / 28 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/024_gate_entries_schema.sql` (Migración con tablas `gate_entries`, `outbox_events`, `idempotency_records`)
- `db/migrations/024_gate_entries_schema.down.sql` (Script de rollback de migración 024)
- `src/server/contracts/dtos/gate.ts` (DTOs `AttendanceRecord`, `AttendanceRecordPage`)
- `src/server/gate/gate_service.ts` (Implementación de `confirmGate`, `listGateEntries`, `getGateEntry` y mapeo seguro)
- `tests/integration/gate-gat-04.test.ts` (Suite completa de pruebas de integración con PostgreSQL real)
- `control/evidencias/T-GAT-04.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-04 completada, 4/7)
