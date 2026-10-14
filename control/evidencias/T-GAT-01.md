# Evidencia de Implementación — T-GAT-01: Jornadas y padrón de puerta

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-01`
- **Requisito Funcional:** `RF-GAT-01`
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Jornadas Independientes por Turno Escolar (`createGateDay`):**
   - El control de ingreso opera por turno y fecha lectiva (`school_id`, `school_day`, `shift_id`).
   - Se demostró que la jornada de la mañana (Primaria) y la jornada de la tarde (Secundaria) tienen sus propios controles y registros independientes para una misma fecha.
   - Restricción de unicidad estricta garantizada por base de datos: `uq_gate_days_school_day_shift`.
2. **Padrón Esperado como Snapshot Inmutable (`app.gate_expected`):**
   - Al abrir la jornada, el sistema consulta las matrículas activas vigentes para ese turno y fecha, fijando un snapshot inmutable con los datos del estudiante, sección, grado y nivel.
   - Nuevas matrículas creadas después de abierta la jornada no alteran retroactivamente el padrón esperado fijado de ese día.
3. **Respeto a Exenciones y Permisos Escolares (`app.exemptions`):**
   - El sistema evalúa exenciones activas para el contexto `GATE` o `ALL` en la fecha lectiva.
   - Los estudiantes con exención aprobada quedan registrados en el snapshot con `exempt = true` y su motivo fundamentado, sin computarse como incumplimiento.
4. **Validación de Calendario Institucional:**
   - La apertura de jornada exige un día lectivo válido según el calendario escolar (`structureService.getCalendar`).
   - Intentos de abrir jornada en días no lectivos (fines de semana, feriados o días con suspensión) son rechazados inmediatamente con `ValidationError`.
5. **Seguridad y Aislamiento Multitenant:**
   - Creación y consulta de jornadas restringidas estrictamente a administradores (`ADMIN`) vigentes (`ForbiddenError`).
   - Turnos sin estudiantes matriculados son rechazados con `ValidationError`.
   - Consultas con identificadores de otra escuela son rechazadas con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-01.test.ts`
- **Casos Probados:**
  - `TC-GAT-01-P`:
    - Creación de jornadas independientes para turno mañana y tarde con padrón esperado propio y sin solapamiento de estudiantes.
    - Registro de exenciones y reflejo automático en el padrón fijado (`exempt = true`, `exemptionReason`).
    - Demostración de snapshot inmutable: matrículas posteriores no mutan el padrón esperado de una jornada abierta.
  - `TC-GAT-01-N`:
    - Rechazo de apertura en día no lectivo según calendario (fin de semana o suspensión) con `ValidationError`.
    - Rechazo de jornada duplicada para el mismo colegio, fecha y turno con `ConflictError`.
    - Rechazo de apertura si el turno no cuenta con alumnos matriculados (`ValidationError`).
    - Rechazo a usuarios sin rol `ADMIN` con `ForbiddenError`.
    - Rechazo de operaciones multitenant cruzadas entre colegios con `NotFoundError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 202
- **Pruebas nuevas:** 8
- **Total acumulado:** 210
- **Archivos de pruebas pasando:** 25 / 25 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/021_gate_schema.sql` (Migración con tablas `gate_points`, `exemptions`, `gate_days` y `gate_expected`)
- `db/migrations/021_gate_schema.down.sql` (Script de rollback de migración 021)
- `src/server/gate/gate_service.ts` (Implementación de `GateService`)
- `tests/integration/gate-gat-01.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/evidencias/T-GAT-01.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-01 completada, 1/7)
