# Evidencia de Implementación: T-COR-01 (RF-COR-01)

> **Actualización 2026-11-05:** las solicitudes nuevas de aula ya no admiten faltas, exenciones ni puntualidad. La evidencia anterior describe el comportamiento previo.

## Datos de la Tarea
- **ID:** T-COR-01
- **Requisito:** RF-COR-01 (Solicitudes posteriores al cierre)
- **Operaciones:** `createUploadTicket` (`POST /uploads`), `requestCorrection` (`POST /corrections`), `withdrawCorrection` (`POST /corrections/{id}/withdraw`), `listCorrections` (`GET /corrections`)
- **Contratos:** DTOs `UploadTicketInput`, `UploadTicket`, `CorrectionInput`, `CorrectionView`, `CorrectionPage`, `VersionedReason` (`src/server/contracts/dtos/correction.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Generación de Tickets de Carga de Evidencia Privada (`createUploadTicket`):**
   - Soporte para propósito `JUSTIFICATION` y `IMPORT` (`AUTHORIZED_PURPOSE`).
   - Restricción de permisos: solo personal autorizado (`ADMIN`, `TEACHER`, `CONTROL_STAFF`) o apoderados vinculados activamente a estudiantes pueden generar tickets para justificaciones. Propósito `IMPORT` reservado exclusivamente a `ADMIN`.
   - Límite máximo de tamaño de archivo: 10 MB (`10485760` bytes).
   - Generación de `objectKey` seguro (`evidence/{schoolId}/{ticketId}_{safeFileName}`), URL de subida temporal y TTL de 15 minutos.

2. **Registro de Solicitudes Posteriores al Cierre (`requestCorrection`):**
   - Docente presenta llegada posterior (`LATE_ARRIVAL`):
     - Restringido a secciones asignadas al docente (`app.section_staff_assignments` con rol `TUTOR` / docente) o donde sea titular/abridor/cerrador de la sesión de aula.
     - Permite declarar `presence = 'PRESENT'`, `punctuality = 'LATE'`, `effectiveArrivalAt`, motivo obligatorio (>= 10 caracteres) y referencia a evidencia privada (`evidenceKey`).
   - Apoderado presenta justificación (`JUSTIFICATION`):
     - Restringido estrictamente a sus propios estudiantes vinculados con estado `ACTIVE` en `app.guardian_student_links`.
     - Solo puede solicitar tipo `JUSTIFICATION`. Intento de solicitar `LATE_ARRIVAL` o de alterar presencia/puntualidad/sustitución es rechazado (`ForbiddenError` / `ValidationError`).
   - Estado de la solicitud: queda registrada en `app.corrections` en estado `SUBMITTED`, `version = 1`.
   - Soporte para `Idempotency-Key` en `app.idempotency_records`: reintentos devuelven la solicitud registrada sin duplicar registros.
   - Auditoría inmutable append-only: registra evento `CORRECTION_REQUESTED` en `app.audit_events`.

3. **Invariante Negativo Obligatorio (TC-COR-01-N):**
   - **"Solicitud no altera asistencia antes de la decisión."**
   - Verificado que ni la creación de solicitudes (`SUBMITTED`) ni su eventual retiro (`WITHDRAWN`) alteran los registros de asistencia en `app.class_results` ni en `app.gate_entries`. La asistencia se mantiene inalterada hasta la decisión formal en `T-COR-02`.

4. **Retiro Voluntario de Solicitud (`withdrawCorrection`):**
   - Autorización estricta (`REQUESTER`): únicamente el usuario que creó la solicitud (`requested_by`) puede retirarla. Intento de retiro por terceros es rechazado con `ForbiddenError`.
   - Estado válido: solo se permite retirar solicitudes en estado `SUBMITTED`. Si ya fue resuelta o retirada previamente, se rechaza con `ConflictError`.
   - Control de concurrencia optimista: exige coincidencia de `expectedVersion`, transiciona a estado `WITHDRAWN`, incrementa versión e inserta auditoría `CORRECTION_WITHDRAWN`.

5. **Consulta y Listado por Ámbito (`listCorrections`):**
   - Retorna `CorrectionPage` (`{ items: CorrectionView[], nextCursor }`).
   - Ámbito de autorización (`REQUESTER_OR_REVIEW_SCOPE`):
     - Apoderado: restringido a ver únicamente solicitudes de sus propios hijos vinculados o creadas por él.
     - Docente: restringido a solicitudes de sus secciones asignadas o creadas por él.
     - Administrador: acceso institucional completo.
   - Filtros soportados: `sectionId`, `studentId`, `state`/`status`, `context` y cursor de paginación.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/correction-cor-01.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 3.83s sobre PostgreSQL real:
  - `TC-COR-01-P`: Generación de upload tickets, solicitud de LATE_ARRIVAL por docente, JUSTIFICATION por apoderado, auditoría y listado por ámbito.
  - `TC-COR-01-P`: Retiro voluntario por solicitante (`withdrawCorrection`) pasando a `WITHDRAWN` versión 2.
  - `TC-COR-01-P`: Idempotencia estricta con replay exacto de `requestCorrection`.
  - `TC-COR-01-N`: Invariante obligatorio verificado (asistencia no alterada en SUBMITTED ni WITHDRAWN).
  - `TC-COR-01-N`: Rechazo a apoderado solicitando para estudiante no vinculado (`ForbiddenError`).
  - `TC-COR-01-N`: Rechazo a apoderado intentando solicitar cambios de presencia o tipos distintos a JUSTIFICATION (`ForbiddenError` / `ValidationError`).
  - `TC-COR-01-N`: Rechazo a docente solicitando para sección no asignada (`ForbiddenError`).
  - `TC-COR-01-N`: Rechazo a docente solicitando en puerta sin permisos (`ForbiddenError`).
  - `TC-COR-01-N`: Rechazo a terceros intentando retirar solicitud ajena (`ForbiddenError`).
  - `TC-COR-01-N`: Rechazo de retiro por estado no SUBMITTED o conflicto de versión (`ConflictError`).
  - `TC-COR-01-N`: Rechazo de ticket > 10MB o propósito no autorizado (`ValidationError` / `ForbiddenError`).

## Archivos Modificados
- `src/server/contracts/dtos/correction.ts`: Agregados DTOs `UploadTicketInputSchema`, `UploadTicketInput`, `UploadTicket`, `CorrectionPage`.
- `src/server/corrections/correction_service.ts`: Implementadas operaciones `createUploadTicket`, `withdrawCorrection`, `listCorrections` con scope y validaciones estrictas de solicitante en `assertRequester` y `requestCorrection`.
- `tests/integration/correction-cor-01.test.ts`: Nueva suite de integración con 10 escenarios automatizados.

## Adaptación de solicitudes de aula — 2026-11-05

Las solicitudes nuevas en contexto CLASS rechazan faltas, exenciones, declaraciones de puntualidad y correcciones de hora; una presencia omitida se solicita mediante `MISSING_RECORD`. GATE conserva sus reglas y las operaciones históricas pueden recuperarse. La decisión y ejecución de solicitudes anteriores es una tarea posterior (T-COR-02).

En PostgreSQL 18.6 temporal aislado, el caso nuevo falló antes del cambio y el módulo `correction-cor-01.test.ts` pasó 11/11 después. La revisión independiente no identificó bloqueos nuevos. No se ejecutaron pruebas de maqueta ni suite global.
