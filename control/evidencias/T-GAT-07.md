# Evidencia de Implementación — T-GAT-07: Ingreso excepcional y contingencia

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-07`
- **Requisito Funcional:** `RF-GAT-07` (y soporte a RF-COR-01, RF-COR-02, docs/05, docs/10, docs/12 y docs/13)
- **Bloque:** 06 — Control de Ingreso y Puerta (Cierre de Bloque)
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Solicitud de Ingreso Excepcional tras Cierre o Contingencia (`requestCorrection`):**
   - El personal de control (`CONTROL_STAFF`), docentes o apoderados pueden registrar una solicitud de corrección para el contexto de puerta (`context = 'GATE'`, `type = 'LATE_ARRIVAL'` o `'MISSING_RECORD'`).
   - Requiere obligatoriamente motivo formal no trivial (`reason` con al menos 10 caracteres) y especificación de la hora efectiva declarada (`requestedChange.effectiveArrivalAt`).
   - La solicitud queda persistida en `app.corrections` con estado inicial `SUBMITTED`.
   - **Regla Crítica:** La solicitud NO altera registros de asistencia en `app.gate_entries` antes de la decisión formal.
2. **Decisión Exclusiva por Administrador (`decideCorrection`):**
   - Para el contexto de puerta (`GATE`), solo un usuario con rol `ADMIN` vigente puede resolver la solicitud.
   - Si un docente/tutor (`TEACHER`) o el personal de control (`CONTROL_STAFF`) intenta resolver la solicitud de puerta, se rechaza de inmediato con `ForbiddenError` (el tutor solo puede decidir sobre su sección en el aula).
3. **Prohibición Estricta de Auto-Aprobación (DT Conservadora):**
   - Si el mismo usuario que presenta la solicitud (`requested_by`) intenta resolverla o aprobarla (`decided_by`), el sistema la rechaza tajantemente con `ConflictError`.
4. **Conservación de Hora Declarada y Fecha de Aprobación en Puerta:**
   - Al aprobarse la solicitud (`decision = 'APPROVED'`), se inserta/actualiza transaccionalmente en `app.gate_entries` el ingreso con:
     - `method = 'EXCEPTIONAL'`
     - `time_source = 'DECLARED'`
     - `effective_arrival_at` fijado en la hora declarada exacta del incidente o llegada médica.
     - `recorded_at` fijado en la fecha/hora exacta en que el administrador aprobó la solicitud.
     - `actor_id` correspondiente al administrador aprobador.
   - Emite el evento de dominio `GateEntryExceptionalApproved.v1` en `app.outbox_events` y la auditoría append-only `GATE_ENTRY_EXCEPTIONAL_APPROVED` en `app.audit_events`.
5. **Aislamiento Estricto Puerta-Aula:**
   - La aprobación del ingreso excepcional en puerta jamás altera, deduce ni fabrica registros o sesiones de aula (`app.class_sessions` / `app.class_entries`).
6. **Rechazo Formal Sin Efecto Secundario:**
   - Si el administrador rechaza la solicitud (`decision = 'REJECTED'`), la corrección se marca como `REJECTED`, registrando el motivo de rechazo en auditoría sin crear ningún registro en `app.gate_entries`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-07.test.ts`
- **Casos Probados:**
  - `TC-GAT-07-P`:
    - Registro de solicitud en `app.corrections` en estado `SUBMITTED` sin mutar asistencias previas; aprobación por `ADMIN` persistiendo ingreso con método `EXCEPTIONAL`, conservando hora declarada y fecha de aprobación.
    - Rechazo formal de solicitud por `ADMIN` sin crear registros de ingreso en puerta.
  - `TC-GAT-07-N`:
    - Rechazo con `ConflictError` ante intento de auto-aprobación del solicitante.
    - Rechazo con `ForbiddenError` ante intento de aprobación por personal de control (`CONTROL_STAFF`).
    - Rechazo con `ForbiddenError` ante intento de aprobación por docente/tutor (`TEACHER`) sobre el contexto de puerta.
    - Rechazo con `ConflictError` ante conflicto de versión optimista (`expectedVersion` no coincidente).
    - Rechazo con `ValidationError` si el motivo de la solicitud tiene menos de 10 caracteres.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 256
- **Pruebas nuevas:** 7
- **Total acumulado:** 263
- **Archivos de pruebas pasando:** 31 / 31 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/026_corrections_schema.sql` (Tabla `app.corrections` con índices y permisos)
- `db/migrations/026_corrections_schema.down.sql` (Rollback de migración 026)
- `src/server/contracts/dtos/correction.ts` (DTOs y esquemas de validación Zod de correcciones)
- `src/server/contracts/dtos/index.ts` (Exportación centralizada de DTOs)
- `src/server/corrections/correction_service.ts` (Implementación de `CorrectionService`)
- `tests/integration/gate-gat-07.test.ts` (Suite completa de integración de T-GAT-07)
- `control/evidencias/T-GAT-07.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06 completado al 100%, 7/7 tareas)
