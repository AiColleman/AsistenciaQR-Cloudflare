# Evidencia de Implementación: T-SUP-03 (RF-SUP-03)

## Datos de la Tarea
- **ID:** T-SUP-03
- **Requisito:** RF-SUP-03 (Detección de discrepancias)
- **Operaciones:** `detectDiscrepancies`, `listDiscrepancies`
- **Contratos:** DTOs `DiscrepancyTypeSchema`, `DiscrepancyStatusSchema`, `DiscrepancyFilterSchema`, `DiscrepancyItemSchema`, `DiscrepancyPageSchema` (`src/server/contracts/dtos/supervision.ts`)
- **Migración BD:** `db/migrations/037_discrepancies_schema.sql` y `.down.sql` (tabla `app.discrepancies`, índices, constraints y unique constraint `(school_id, student_id, school_day, discrepancy_type)`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Ciclo TDD Observado
1. **Fase RED:**
   - Se redactó la suite `tests/integration/supervision-sup-03.test.ts` con escenarios positivos (`TC-SUP-03-P`) y negativos obligatorios (`TC-SUP-03-N`).
   - Se ejecutó Vitest y se observaron fallos reales de compilación/ejecución:
     `TypeError: supervisionService.detectDiscrepancies is not a function` y `supervisionService.listDiscrepancies is not a function`.
2. **Fase GREEN:**
   - Se aplicó la migración 037 creando la tabla `app.discrepancies` con restricciones de integridad.
   - Se definieron los contratos DTO en `src/server/contracts/dtos/supervision.ts`.
   - Se implementaron los métodos `detectDiscrepancies` y `listDiscrepancies` en `src/server/supervision/supervision_service.ts`.
   - Se re-ejecutó Vitest observando 7/7 pruebas pasando (100% GREEN) en 3.71s de ejecución de pruebas.

## Comportamiento Implementado
1. **Detección idempotente de discrepancias (`detectDiscrepancies`):**
   - Compara las evidencias observadas de Puerta (`app.gate_entries`) y de Aula (`app.class_results`) para una jornada y sección/colegio.
   - Tipos de discrepancia soportados:
     - `ENTRY_ABSENT`: Estudiante con registro de ingreso en puerta (`ENTRY`) pero ausente en aula (`ABSENT`).
     - `NO_ENTRY_PRESENT`: Estudiante con asistencia en aula (`PRESENT`) sin registro de ingreso en puerta (`NO_ENTRY`).
   - **Invariante normativo (Lenguaje no acusatorio):** El motivo registrado para la discrepancia no utiliza terminología disciplinaria ni acusaciones de conducta (prohibido calificar como "fuga", "evasión" o "escapó"), formulándose estrictamente como "Revisión interna de diferencia...".
   - **Invariante normativo (Alineación con ciclo de vida de aula):**
     - Solo evalúa sesiones formalmente concluidas (`state = 'CLOSED'`).
     - Sesiones en estado `OPEN` o `PLANNED` no generan discrepancias.
     - Sesiones con calidad en revisión (`quality_status = 'REQUIRES_REVIEW'`) no generan discrepancias definitivas.
   - **Exenciones aprobadas:** Estudiantes con exención vigente en el contexto evaluado no generan falsas discrepancias.
   - **Idempotencia:** Mediante `ON CONFLICT (school_id, student_id, school_day, discrepancy_type) DO UPDATE`, repetir la detección actualiza los datos sin duplicar registros.
2. **Consulta y filtrado de discrepancias (`listDiscrepancies`):**
   - Autorización estricta por rol:
     - `ADMIN`: acceso global a todas las discrepancias del colegio.
     - `TUTOR`: filtrado forzoso a las secciones sobre las cuales tiene asignación activa de tutor.
     - Otros roles (ej. docentes sin tutoría): rechazo inmediato con `ForbiddenError`.
   - Soporta filtros por fecha (`schoolDay`), sección (`sectionId`), estudiante (`studentId`), estado (`status`) y tipo de discrepancia (`discrepancyType`), con paginación cursor-based opaca.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/supervision-sup-03.test.ts`
- **Resultados:** 7 tests ejecutados, 7 exitosos (100% GREEN) en 3.71s sobre PostgreSQL 18.6 real:
  - `TC-SUP-03-P`: Aceptación positiva: ENTRY + ABSENT en sesión cerrada genera revisión sin acusar conducta ("fuga").
  - `TC-SUP-03-P`: Detección idempotente: Repetir detección sobre la misma jornada no duplica casos.
  - `TC-SUP-03-P`: Tutor consulta listDiscrepancies y solo ve las discrepancias de su sección asignada.
  - `TC-SUP-03-N`: Invariante negativo obligatorio: Aula pendiente (OPEN o PLANNED) no produce falsa discrepancia definitiva.
  - `TC-SUP-03-N`: Invariante negativo obligatorio: Calidad en revisión (REQUIRES_REVIEW) no produce falsa discrepancia definitiva.
  - `TC-SUP-03-N`: Rechaza consulta de discrepancias a roles no autorizados con ForbiddenError.
  - `TC-SUP-03-N`: Tutor intentando listar discrepancias de una sección ajena es rechazado con ForbiddenError.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 y 0 errores.

## Trazabilidad y Archivos Modificados
- `db/migrations/037_discrepancies_schema.sql`: Esquema DDL de discrepancias.
- `db/migrations/037_discrepancies_schema.down.sql`: Script de rollback DDL.
- `src/server/contracts/dtos/supervision.ts`: Contratos DTO y esquemas Zod de discrepancias.
- `src/server/supervision/supervision_service.ts`: Implementación de `detectDiscrepancies` y `listDiscrepancies`.
- `tests/integration/supervision-sup-03.test.ts`: 7 pruebas de integración TDD.
- `odd/tasks/supervision-direccion-v3.md`: Trazabilidad ODD de `T-SUP-03` actualizada a DONE.
- `control/estado_implementacion.md`: Registro de estado de `T-SUP-03` actualizado a DONE.
