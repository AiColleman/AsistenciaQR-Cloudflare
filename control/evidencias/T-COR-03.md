# Evidencia de Implementación: T-COR-03 (RF-COR-03)

> **Actualización 2026-11-06:** el resumen de aula distingue «No registrado» de una lista pendiente. La evidencia anterior se conserva para resultados históricos; la adaptación de las exenciones existentes permanece pendiente por DEC-16.

## Datos de la Tarea
- **ID:** T-COR-03
- **Requisito:** RF-COR-03 (Exenciones y justificaciones)
- **Operaciones:** `createExemption` (`POST /exemptions`), `revokeExemption` (`POST /exemptions/{id}/revoke`), `listExemptions` (`GET /exemptions`), `getAttendanceSummary`
- **Contratos:** DTOs `ExemptionInputSchema`, `ExemptionInput`, `Exemption`, `ExemptionPage`, `AttendanceSummary` (`src/server/contracts/dtos/correction.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Exención Escolar Previa por Contexto (`createExemption`):**
   - Contextos soportados: `GATE`, `CLASS` y `BOTH` (persistido normativamente como `ALL` en `app.exemptions`).
   - Autorización por roles y ámbitos (`ADMIN_OR_CLASS_TUTOR`):
     - `ADMIN`: autorizado para registrar exenciones institucionales en cualquier contexto (`GATE`, `CLASS`, `BOTH`).
     - `TEACHER` (Tutor): restringido estrictamente al contexto `CLASS` y a estudiantes matriculados en la sección a su cargo (`app.section_staff_assignments` con `role_type = 'TUTOR'`, `status = 'ACTIVE'`).
     - Intento de un tutor de crear exenciones para `GATE` o `BOTH` se rechaza con `ForbiddenError` ("Acción restringida: solo un administrador vigente puede otorgar exenciones que incluyan el contexto de puerta").
     - Intento de un tutor de exonerar a un alumno de otra sección se rechaza con `ForbiddenError`.
     - Intento de un apoderado de registrar exenciones se rechaza con `ForbiddenError`.
   - Validaciones estrictas: `from <= to` (`ValidationError` en caso de fechas invertidas), verificación de estudiante activo (`NotFoundError` / `ConflictError`), soporte para `Idempotency-Key` en `app.idempotency_records`.
   - Auditoría append-only: registra evento `EXEMPTION_CREATED` en `app.audit_events`.

2. **Revocación de Exenciones (`revokeExemption`):**
   - Transiciona el estado de la exención de `APPROVED` a `REVOKED` en `app.exemptions`.
   - Control de concurrencia optimista: exige coincidencia exacta de `expectedVersion`, rechazando desajustes con `ConflictError` (HTTP 409).
   - Valida que la exención no haya sido revocada previamente (rechaza con `ConflictError`).
   - Autorización: valida que tutores no puedan revocar exenciones de puerta y que solo el tutor de la sección o un ADMIN puedan revocar la exención.
   - Auditoría append-only: registra evento `EXEMPTION_REVOKED` en `app.audit_events`.

3. **Consulta de Exenciones por Ámbito (`listExemptions`):**
   - Filtros soportados: `studentId`, `from`, `to`, `context`, `cursor`, `limit`.
   - Paginación cursor-based devolviendo `ExemptionPage` (`{ items: Exemption[], nextCursor }`).
   - Ámbitos de visibilidad:
     - Apoderado: ve únicamente las exenciones de sus hijos vinculados con `ACTIVE`.
     - Tutor: ve únicamente las exenciones de los estudiantes matriculados en sus secciones asignadas.
     - Administrador: acceso completo institucional.

4. **Invariante Crítico de Aceptación Normativa (`getAttendanceSummary`):**
   - **"Ausencia justificada sigue en total de ausencias con desglose."**
     - Al calcular el resumen de asistencia (`AttendanceSummary`), las ausencias que cuentan con `justification = 'JUSTIFIED'` permanecen contabilizadas dentro de `absentOrNoEntry` (el total institucional de faltas), y se desglosan simultáneamente en el contador explícito `justifiedAbsences`.
   - **"Justificar no transforma tarde en puntual ni ausencia en presencia."**
     - Se demostró y verificó que justificar una falta jamás incrementa `presentOrEntry` ni disminuye `absentOrNoEntry`.
     - Se demostró que una llegada tardía justificada sigue contando como tardanza (`late`), sin convertirse en puntual (`onTime`).

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/correction-cor-03.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 3.12s sobre PostgreSQL 18.6 real:
  - `TC-COR-03-P`: Registro de exenciones previas por ADMIN (GATE) y Tutor (CLASS), con listado autorizado por ámbito (admin, tutor, apoderado).
  - `TC-COR-03-P`: Revocación de exención (`revokeExemption`) pasando a REVOKED, incrementando versión y registrando auditoría `EXEMPTION_REVOKED`.
  - `TC-COR-03-P`: REGLA CRÍTICA VERIFICADA: Alumno con 2 ausencias (1 justificada y 1 injustificada) refleja `absentOrNoEntry = 2` y `justifiedAbsences = 1`, con ratio de asistencia exacto del 50%.
  - `TC-COR-03-N`: REGLA OBLIGATORIA: Justificar una ausencia mantiene `presentOrEntry` en 0 y conserva `absentOrNoEntry` en 1.
  - `TC-COR-03-N`: REGLA OBLIGATORIA: Tutor intentando registrar exenciones de puerta (GATE o BOTH) rechazado con `ForbiddenError`.
  - `TC-COR-03-N`: REGLA OBLIGATORIA: Tutor intentando registrar exenciones para estudiantes de sección ajena rechazado con `ForbiddenError`.
  - `TC-COR-03-N`: Validación de fechas invertidas (`from > to`) rechazada con `ValidationError` (422).
  - `TC-COR-03-N`: Concurrencia optimista en revocación (`expectedVersion` desfasada) rechazada con `ConflictError` (409).
  - `TC-COR-03-N`: Intento de re-revocar exención ya revocada rechazado con `ConflictError` (409).
  - `TC-COR-03-N`: Apoderado intentando registrar exenciones rechazado con `ForbiddenError` (403).

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/correction.ts`: Agregados esquemas y DTOs estrictos `ExemptionInputSchema`, `ExemptionInput`, `Exemption`, `ExemptionPage`, `AttendanceSummary`.
- `src/server/corrections/correction_service.ts`: Implementadas operaciones `createExemption`, `revokeExemption`, `listExemptions`, y `getAttendanceSummary`.
- `tests/integration/correction-cor-03.test.ts`: Suite de pruebas de integración con 10 escenarios rigurosos.
- `control/evidencias/T-COR-03.md`: Este documento de evidencia.
- **Próxima tarea elegible:** `T-COR-04` (Enmienda de padrón, RF-COR-04).

## Adaptación del resumen de aula — 2026-11-06

El resumen cuenta por separado los estudiantes sin registro de listas cerradas y los pendientes de listas no cerradas; no convierte los primeros en falta. Los resultados históricos y el resumen de puerta se conservan. Ambas fuentes se leen en una sola sentencia para evitar mezclar instantáneas y contar una lista dos veces. La tasa heredada sigue calculándose solo sobre resultados evaluados; no representa la cobertura del padrón.

En PostgreSQL 18.6 temporal aislado, el caso de no registrado falló antes del ajuste. La revisión independiente detectó un doble conteo concurrente; un caso de intercalado falló antes de la corrección y pasó después. El módulo `correction-cor-03.test.ts` pasó 12/12 y la revisión limitada confirmó la corrección. No se probaron maquetas ni suite global.
