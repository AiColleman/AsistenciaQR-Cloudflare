# Evidencia de Implementación: T-COR-02 (RF-COR-02)

> **Actualización 2026-11-06:** la evidencia anterior describe correcciones de tardanza de aula que ya no forman parte de la regla vigente. La adaptación se detalla al final.

## Datos de la Tarea
- **ID:** T-COR-02
- **Requisito:** RF-COR-02 (Decisión de corrección)
- **Operaciones:** `decideCorrection` (`POST /corrections/{id}/decide`)
- **Contratos:** DTOs `DecisionInputSchema`, `DecisionInput`, `CorrectionView` (`src/server/contracts/dtos/correction.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Comprobación de Contexto y Autorización por Objeto (`decideCorrection`):**
   - **Contexto GATE**: Exclusivo para administradores (`ADMIN`). Si un tutor, docente o personal sin rol ADMIN intenta resolver una corrección de puerta, se rechaza inmediatamente con `ForbiddenError` ("Acción restringida: solo un administrador vigente de la institución puede decidir correcciones en el contexto de puerta").
   - **Contexto CLASS**: Autorizado para el tutor vigente de la sección del estudiante (`app.section_staff_assignments` con `role_type = 'TUTOR'`, `status = 'ACTIVE'`, vigencia para `school_day`) o para un administrador institucional (`ADMIN`). Intento de resolución por tutores de otras secciones o docentes no asignados como tutor se rechaza con `ForbiddenError` ("Acción restringida: solo el tutor vigente de la sección o un administrador puede decidir correcciones de aula").

2. **Prohibición Estricta de Auto-Aprobación (DT conservadora):**
   - El usuario solicitante (`requested_by`) NO puede aprobar ni resolver su propia solicitud. Se valida `correction.requested_by === actorId` y se rechaza con `ConflictError` ("No se permite auto-aprobación: el usuario que solicita no puede resolver su propia solicitud").

3. **Concurrencia Optimista y Validación de Estado:**
   - Exige coincidencia exacta de `correction.version === validated.expectedVersion`; en caso de desajuste, rechaza con `ConflictError` (HTTP 409).
   - Valida que la solicitud se encuentre en estado `SUBMITTED`; solicitudes ya resueltas (`APPROVED`, `REJECTED`, `WITHDRAWN`) rechazan re-decisión con `ConflictError` (HTTP 409).

4. **Efectos Autorizados Atómicos en Aprobación (`APPROVED`):**
   - **Aislamiento Estricto de Contextos:**
     - La aprobación de una corrección de aula modifica única y exclusivamente el contexto de aula (`app.class_results`), dejando el contexto de puerta (`app.gate_entries`) completamente inalterado.
     - La aprobación de una corrección de puerta modifica únicamente `app.gate_entries`, dejando el aula inalterada.
   - **Llegada posterior a cierre (`LATE_ARRIVAL` en CLASS):**
     - Actualiza el registro de aula de `ABSENT` a `presence = 'PRESENT'`, con puntualidad declarada, `time_source = 'DECLARED_CORRECTION'`, `method = 'EXCEPTIONAL'`, incrementa versión y actualiza timestamp.
     - La sesión de aula permanece en estado `CLOSED`.
   - **Justificación (`JUSTIFICATION` en CLASS):**
     - Actualiza `justification = 'JUSTIFIED'` conservando intactas la presencia (sigue en `ABSENT`) y puntualidad originales.
   - **Alumno equivocado (`WRONG_STUDENT` en CLASS):**
     - Invalida auditadamente el registro erróneo (`status = 'INVALIDATED'`, `presence = 'INVALIDATED'`).
     - Inserta/activa el registro del alumno reemplazante con `presence = 'PRESENT'` y `method = 'EXCEPTIONAL'`.
   - **Corrección de hora (`TIME_CORRECTION` en CLASS):**
     - Actualiza `effective_arrival_at` y puntualidad conservando origen con `time_source = 'DECLARED_CORRECTION'`.
   - **Eventos Outbox Normativos:**
     - Emite evento outbox transaccional `ClassroomAttendanceCorrected.v1` (`aggregateType: 'CLASS_RESULT'`) para aula, o `GateEntryCorrected.v1` (`aggregateType: 'GATE_ENTRY'`) para puerta, cumpliendo estrictamente con `contracts/eventos.schema.json`.
   - **Auditoría Append-Only:**
     - Registra `CLASSROOM_ATTENDANCE_CORRECTED` o `GATE_ENTRY_EXCEPTIONAL_APPROVED` y la decisión `CORRECTION_APPROVED` o `CORRECTION_REJECTED` en `app.audit_events`.

5. **Rechazo de Solicitud (`REJECTED`):**
   - Transiciona `status = 'REJECTED'`, registra autor y motivo de decisión.
   - Ningún registro de asistencia (ni aula ni puerta) es modificado.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/correction-cor-02.test.ts`
- **Resultados:** 13 tests ejecutados, 13 exitosos (100% GREEN) en ~5.0s sobre PostgreSQL 18.6 real:
  - `TC-COR-02-P`: Tutor aprueba llegada tardía (`LATE_ARRIVAL`) de su sección, cambiando aula a PRESENT y emitiendo outbox normativo `ClassroomAttendanceCorrected.v1`.
  - `TC-COR-02-P`: Aislamiento estricto verificado: puerta no alterada al resolver aula.
  - `TC-COR-02-P`: Sesión cerrada continúa en estado CLOSED.
  - `TC-COR-02-P`: ADMIN resuelve corrección de GATE generando ingreso excepcional sin alterar registros de aula.
  - `TC-COR-02-P`: Rechazo formal (`REJECTED`) mantiene registros de asistencia completamente inalterados.
  - `TC-COR-02-P`: Solicitud `JUSTIFICATION` aprobada actualiza dimensión a JUSTIFIED conservando presencia ABSENT y puntualidad.
  - `TC-COR-02-P`: Solicitud `WRONG_STUDENT` aprobada invalida registro anterior y da de alta al estudiante reemplazante.
  - `TC-COR-02-P`: Solicitud `TIME_CORRECTION` aprobada actualiza hora efectiva con fuente `DECLARED_CORRECTION`.
  - `TC-COR-02-N`: REGLA OBLIGATORIA: auto-aprobación rechazada (`ConflictError`).
  - `TC-COR-02-N`: REGLA OBLIGATORIA: tutor de sección ajena rechazado con `ForbiddenError`.
  - `TC-COR-02-N`: REGLA OBLIGATORIA: tutor intentando decidir puerta rechazado con `ForbiddenError`.
  - `TC-COR-02-N`: Concurrencia optimista (`expectedVersion` desfasada) rechazada con `ConflictError` (409).
  - `TC-COR-02-N`: Re-resolución de solicitud no SUBMITTED rechazada con `ConflictError` (409).
  - `TC-COR-02-N`: Solicitud inexistente rechazada con `NotFoundError` (404).
  - `TC-COR-02-N`: Apoderado intentando decidir rechazado con `ForbiddenError` (403).

## Trazabilidad y Archivos Modificados
- `src/server/corrections/correction_service.ts`: Implementación completa de validaciones de tutor/admin, anti-self-approval, actualización de resultados de aula por tipo de corrección, eventos outbox normativos y auditoría.
- `tests/integration/correction-cor-02.test.ts`: Suite de pruebas de integración con 13 escenarios exhaustivos.
- `control/evidencias/T-COR-02.md`: Este documento de evidencia.
- **Próxima tarea elegible:** `T-COR-03` (Exenciones y justificaciones, RF-COR-03).

## Adaptación de decisiones de aula — 2026-11-06

Una corrección aprobada de presencia omitida registra `PRESENT` sin puntualidad ni hora de llegada declarada, previa verificación de lista cerrada, fecha, padrón y ausencia de otro resultado activo. Las solicitudes históricas incompatibles no pueden aprobarse con la regla anterior; pueden rechazarse. Una justificación sin resultado se conserva como decisión sin fabricar una falta. La rectificación de alumno usa presencia neutral y valida el padrón del reemplazo. Los cambios son transaccionales y no modifican puerta ni reclasifican automáticamente registros históricos.

En PostgreSQL 18.6 temporal aislado, tres casos nuevos fallaron antes del ajuste y el módulo `correction-cor-02.test.ts` pasó 15/15 después. Se repitió una regresión seleccionada de T-COR-01 tras extraer la validación compartida: 1/1. El primer intento del módulo tuvo un fallo de fixture al consultar un evento anterior y se corrigió. La revisión independiente no identificó bloqueos nuevos; registró riesgos previos en validación de sesión para otras correcciones y datos de eventos. No se ejecutaron pruebas de maqueta ni suite global.
