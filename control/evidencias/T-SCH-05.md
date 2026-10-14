# Evidencia de Implementación — T-SCH-05: Docentes, tutores y reemplazos

## 1. Identificación y Requisitos
- **Tarea:** `T-SCH-05`
- **Requisito Funcional:** `RF-SCH-05`
- **Bloque:** 02 — Estructura Escolar (Tarea final del bloque)
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Asignación de Personal Docente por Sección (`app.section_staff_assignments`):**
   - Se modelan los tres roles de asignación operativa:
     - `TUTOR`: Tutor titular anual de la sección con potestad de seguimiento y justificaciones de aula.
     - `FIRST_REGISTRAR`: Docente previsto para la toma de control de primera hora.
     - `SUBSTITUTE`: Reemplazo temporal acotado estrictamente a una vigencia delimitada (`valid_from` a `valid_to`).
2. **Salvaguarda de Tutor Titular Único por Sección (Como DT):**
   - Solo puede existir un único tutor titular activo para una sección en un rango de fechas. Cualquier intento de asignar un segundo tutor con fechas solapadas sin revocar previamente el anterior es rechazado con `ConflictError`.
3. **Acceso Acotado a la Vigencia y Salvaguarda de Sección Ajena:**
   - La función `assertTeacherSectionAccess` valida en tiempo de ejecución si el docente tiene una asignación activa y vigente para la fecha solicitada:
     - Reemplazos (`SUBSTITUTE`) están autorizados **únicamente** dentro del rango `[valid_from, valid_to]`. Intentos de operar antes o después de la vigencia son rechazados con `ForbiddenError`.
     - Docente sin asignación en una sección ajena es rechazado inmediatamente con `ForbiddenError` (fallo obligatorio demostrado).
4. **Validación de Roles y Permisos de Gestión:**
   - Solo cuentas con rol institucional `TEACHER` pueden recibir asignaciones en secciones. Intentos de asignar cuentas con rol `CONTROL_STAFF` o ajenas son rechazados con `ValidationError`.
   - La administración de asignaciones (`createStaffAssignment`, `revokeStaffAssignment`) está estrictamente restringida al rol `ADMIN` (`ForbiddenError` para otros roles).
5. **Revocación Inmediata y Control de Concurrencia Optimista:**
   - `revokeStaffAssignment` finaliza la asignación de forma auditada (`STAFF_ASSIGNMENT_REVOKED`), revocando de inmediato el acceso del docente a la sección e incrementando la versión bajo control optimista (`expectedVersion`).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/structure-sch-05.test.ts`
- **Casos Probados:**
  - `TC-SCH-05-P`:
    - ADMIN asigna a Docente 1 como TUTOR titular anual de Sección 1.° A (`2026-03-01` a `2026-12-20`).
    - Verificación de acceso autorizado de Docente 1 durante el año escolar (`assertTeacherSectionAccess`).
    - ADMIN asigna a Docente 2 como Reemplazo temporal (`SUBSTITUTE`) para la semana del `2026-04-06` al `2026-04-10`.
    - Docente 2 autorizado dentro de la semana asignada (`2026-04-08`).
    - Docente 2 NO autorizado antes (`2026-04-01`) ni después (`2026-04-15`) de su vigencia.
    - Listado de asignaciones activas de la sección (`listStaffAssignments`).
    - Revocación de asignación de Docente 1 (`revokeStaffAssignment`) y pérdida inmediata de acceso a la sección.
  - `TC-SCH-05-N`:
    - Docente sin asignación intentando operar sección es rechazado con `ForbiddenError`.
    - Docente asignado a Sección 1.° A intentando operar Sección 3.° B (ajena) es rechazado con `ForbiddenError`.
    - Intento de segundo tutor titular activo solapado en la misma sección es rechazado con `ConflictError`.
    - Intento de asignar cuenta sin rol `TEACHER` (ej. personal de puerta) es rechazado con `ValidationError`.
    - Fechas invertidas (`validFrom > validTo`) es rechazado con `ValidationError`.
    - Asignación a sección inexistente es rechazada con `NotFoundError`.
    - Desfasaje de versión optimista en revocación es rechazado con `ConflictError`.
    - Intento de gestión de asignaciones por usuarios sin rol ADMIN es rechazado con `ForbiddenError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 107
- **Pruebas nuevas:** 9
- **Total acumulado:** 116
- **Archivos de pruebas pasando:** 13 / 13 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/010_staff_assignments_schema.sql` (Migración de tabla `app.section_staff_assignments` y permisos)
- `db/migrations/010_staff_assignments_schema.down.sql` (Script de rollback)
- `src/server/contracts/dtos/structure.ts` (DTOs y esquemas Zod para asignaciones de personal)
- `src/server/structure/structure_service.ts` (Métodos `createStaffAssignment`, `listStaffAssignments`, `revokeStaffAssignment`, `assertTeacherSectionAccess`)
- `tests/integration/structure-sch-05.test.ts` (Suite de pruebas de integración)
- `odd/tasks/estructura-escolar-v3.md` (Cierre formal de T-SCH-05 y del Bloque 02 Estructura Escolar)
- `control/estado_implementacion.md` (Estado formal de tareas)
