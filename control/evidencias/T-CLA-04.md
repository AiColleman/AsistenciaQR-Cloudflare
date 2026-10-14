# Evidencia de Implementación — T-CLA-04: Presencia confirmada en aula

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-04`
- **Requisito Funcional:** `RF-CLA-04` (y soporte a RF-CLA-05, docs/06, docs/12 y docs/13)
- **Bloque:** 07 — Control de Asistencia en Aula
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Independencia Absoluta de Puerta y Aula (Regla Normada No Negociable, TC-CLA-04-P):**
   - No se exige ni consulta registro de ingreso de puerta para confirmar presencia en aula.
   - Un estudiante sin ingreso en puerta (`app.gate_entries` con 0 registros) obtiene confirmación exitosa de presencia en aula (`state = 'PRESENT'`).
   - Confirmar asistencia en aula NO fabrica, altera ni inserta registros en `app.gate_entries` (se mantiene en 0).
2. **Confirmación Atómica y Consumo de Ficha Preview (`confirmClass` / `confirmClassPresence`):**
   - Transacción atómica con bloqueo estricto `FOR UPDATE OF sp, cs` sobre `app.scan_previews` y `app.class_sessions`.
   - Marca el preview como `CONSUMED` con `result_id` apuntando a `app.class_results.id`.
   - Persiste registro de asistencia en `app.class_results` con `presence = 'PRESENT'`.
3. **Control Estricto de Titularidad y Rechazo de Docente Ajeno (TC-CLA-04-N):**
   - Solo el docente propietario vigente (`owner_id`) de la sesión de aula abierta (o un `ADMIN`) puede confirmar presencia.
   - Un docente ajeno o no asignado a la titularidad es rechazado con `ForbiddenError`.
4. **Verificación de Sesión OPEN y Snapshot Roster Inmutable:**
   - La sesión debe estar en estado `OPEN`; si está en `CLOSED` o `PLANNED`, es rechazada con `ConflictError` (`SESSION_CLOSED`).
   - Verifica pertenencia contra el padrón snapshot en `app.class_roster`; si un estudiante pertenece a otra sección es rechazado con `ConflictError` (`WRONG_SECTION`).
5. **Prevención de Duplicados / Doble Clic (TC-CLA-04-N):**
   - Máximo un registro activo por estudiante por sesión de aula (`app.class_results (session_id, student_id) WHERE status = 'ACTIVE'`).
   - Máximo un registro activo por estudiante por jornada escolar (`app.class_results (school_id, student_id, school_day) WHERE status = 'ACTIVE'`).
   - Un segundo escaneo o confirmación del mismo estudiante lanza `ConflictError` (`ALREADY_REGISTERED`) sin sumar otro día asistido.
6. **Idempotencia Total con `Idempotency-Key` (Integración con T-OPS-02):**
   - Hash canónico de la petición (`requestHash`).
   - Replay idempotente con la misma clave devuelve el `AttendanceRecord` original con código 201 sin crear registros duplicados.
   - Reutilización de la misma clave con cuerpo diferente falla con `IdempotencyMismatchError`.
7. **Emisión de Eventos Outbox (Integración con T-OPS-03):**
   - Emite atómicamente el evento de dominio `ClassroomAttendanceRecorded.v1` en `app.outbox_events`.
   - Crea las entregas en `app.event_deliveries` para sincronización interna garantizada.
8. **Auditoría Append-Only (Integración con T-OPS-01):**
   - Emite registro inmutable `CLASSROOM_ATTENDANCE_CONFIRMED` en `app.audit_events` con actor, sesión, estudiante y detalles.
9. **Recuperabilidad al Recargar (`getClassResults` y `getClassResult`):**
   - `getClassResults` lista los resultados de la sesión para docentes autorizados.
   - `getClassResult` recupera un registro específico por ID.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/classroom-cla-04.test.ts`
- **Resultados:** 9/9 tests pasando al 100% GREEN.
- **Suite Completa de Regresión:** 41/41 suites, 340/340 tests pasando al 100% GREEN (cero regresiones).

---

## 4. Archivos Modificados / Creados
- `db/migrations/032_class_results_schema.sql`: Migración de tabla `app.class_results` e índices de unicidad.
- `db/migrations/032_class_results_schema.down.sql`: Script de reversión.
- `src/server/contracts/dtos/classroom.ts`: DTOs `ConfirmInputSchema` y `ConfirmInput`.
- `src/server/classroom/classroom_service.ts`: Implementación de `confirmClass`, `confirmClassPresence`, `getClassResults`, `getClassResult`, `mapClassResultRow`.
- `tests/integration/classroom-cla-04.test.ts`: 9 pruebas de integración para TC-CLA-04-P y TC-CLA-04-N.
- `odd/tasks/control-asistencia-aula-v3.md`: Estado de tarea actualizado a `DONE`.
- `control/evidencias/T-CLA-04.md`: Este documento de evidencia.

---

## 5. Próxima Tarea Elegible
- **`T-CLA-05`**: Puntualidad por procedimiento (`RF-CLA-05` — modalidades `AT_ARRIVAL` y `ROLL_CALL`).
