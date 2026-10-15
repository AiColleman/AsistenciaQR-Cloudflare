# Evidencia de Implementación: T-POR-01 (RF-POR-01)

## Datos de la Tarea
- **ID:** T-POR-01
- **Requisito:** RF-POR-01 (Portal familiar hoy)
- **Operaciones:** `listFamilyStudents`, `getFamilyToday`
- **Contratos:** DTOs `AttendanceRecordSchema`, `DailyHistorySchema`, `GateMissingStateSchema`, `ClassSessionStateSchema`, `FamilyStudentItemSchema`, `FamilyStudentPageSchema`, `FamilyTodaySchema`, `FamilyStudentsQuerySchema` (`src/server/contracts/dtos/portal.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 10
- **Pruebas previas del bloque:** 0 pruebas
- **Pruebas implementadas en esta tarea:** 9 pruebas (4 positivas `TC-POR-01-P`, 5 negativas `TC-POR-01-N`)
- **Total acumulado del Bloque 10 al cerrar T-POR-01:** 9 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (9/9 passing)

## Comportamiento Implementado
1. **Listado de Hijos del Apoderado (`listFamilyStudents`):**
   - Resuelve la cuenta apoderado (`app.accounts`) hacia su registro familiar (`app.guardians`) validando pertenencia institucional (`account_id = actorId AND school_id = schoolId AND status = 'ACTIVE'`).
   - Consulta vínculos formales vigentes en `app.guardian_student_links` (`status = 'ACTIVE'`, `valid_from <= today`, `valid_to IS NULL OR valid_to >= today`) cruzados con `app.students` (`status = 'ACTIVE'`).
   - Retorna padrón ordenado y limpio de datos personales (`code`, `givenNames`, `familyNames`, etc.), garantizando que un apoderado solo visualiza a sus hijos vinculados y no accede a menores ajenos.
   - Soporte para consulta institucional por `ADMIN`.
   - Soporte para paginación determinista opcional con `limit` y `cursor` en Base64.

2. **Detalle Familiar de Hoy (`getFamilyToday`):**
   - Autorización estricta por objeto (`CURRENT_GUARDIAN_LINK`): si el actor es `GUARDIAN`, valida que exista vínculo formal activo y vigente con el `studentId` solicitado. Cualquier intento de cambiar ID a un estudiante ajeno es abortado de inmediato con `ForbiddenError`.
   - Cuentas no autorizadas (`TEACHER` no apoderado, cuentas inactivas) son rechazadas con `ForbiddenError`.
   - Consultas de estudiantes inexistentes por `ADMIN` retornan `NotFoundError`.
   - Resuelve el estado de matrícula activa del estudiante y su sección.
   - **Independencia normativa Puerta y Aula:**
     - **Control Puerta:** Consulta `app.gate_entries` vinculado a `app.gate_days` para la jornada (`school_day`). Si hay marcación activa, expone estado `ENTRY` con su puntualidad real (`ON_TIME` / `LATE`), método (`QR` / `MANUAL`) y marca temporal de observación. Si no hay marcación, evalúa exención formal en `app.exemptions` (`EXEMPT`) o reporta jornada en curso (`PENDING`).
     - **Control Aula:** Consulta la sesión de aula de la sección (`app.class_sessions`) y el resultado individual del estudiante (`app.class_results`).
     - **Invariante Crítico de Protección Familiar:** Si la sesión de aula está abierta o en curso (`OPEN`), o si el docente aún no ha registrado la asistencia del alumno, el portal expone `classroom: null` y `classSessionState: 'OPEN'`. Bajo ninguna circunstancia se fabrica, deduce ni imputa una «falta» o «ausencia definitiva» al apoderado mientras la sesión no haya sido cerrada formalmente.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/portal-por-01.test.ts`
- **Resultados:** 9 tests ejecutados, 9 exitosos (100% GREEN) en 7.9s sobre PostgreSQL 18.6 real:
  - `TC-POR-01-P`: Aceptación positiva 1: Apoderado lista a sus hijos vinculados con datos limpios y selector disponible.
  - `TC-POR-01-P`: Aceptación positiva 2: Seleccionar un hijo muestra sus estados independientes de puerta y aula.
  - `TC-POR-01-P`: Aceptación positiva 3: Sesión en curso o sin registrar no imputa falta definitiva al apoderado (`classroom: null`, `classSessionState: 'OPEN'`).
  - `TC-POR-01-P`: Aceptación positiva 4: Estudiante con exención formal muestra exención en puerta (`gateMissingState: 'EXEMPT'`).
  - `TC-POR-01-N`: Invariante negativo obligatorio 1: Cambiar ID a un estudiante que no es hijo es rechazado con `ForbiddenError`.
  - `TC-POR-01-N`: Invariante negativo obligatorio 2: Vínculo familiar revocado elimina acceso de inmediato con `ForbiddenError`.
  - `TC-POR-01-N`: Invariante negativo obligatorio 3: Usuario con rol docente o sin apoderado asociado es rechazado con `ForbiddenError`.
  - `TC-POR-01-N`: Invariante negativo obligatorio 4: Consulta de estudiante inexistente por `ADMIN` es rechazada con `NotFoundError`.
  - `TC-POR-01-N`: Invariante negativo obligatorio 5: Apoderado con cuenta inactiva es rechazado con `ForbiddenError`.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 sin errores.

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/portal.ts`: DTOs normativos Zod `.strict()` para portal familiar.
- `src/server/contracts/dtos/index.ts`: Re-exportación de contratos de portal familiar.
- `src/server/families/family_portal_service.ts`: Implementación del servicio de dominio `FamilyPortalService`.
- `tests/integration/portal-por-01.test.ts`: Suite de pruebas de integración con PostgreSQL real.
- `control/evidencias/T-POR-01.md`: Evidencia documental de la tarea.
- `odd/tasks/portal-familiar-v3.md`: Ficha técnica y trazabilidad ODD actualizada.
- `control/estado_implementacion.md`: Registro de tareas del proyecto actualizado a DONE.
