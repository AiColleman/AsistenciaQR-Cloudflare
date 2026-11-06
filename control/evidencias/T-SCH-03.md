# Evidencia de Implementación — T-SCH-03: Horarios versionados independientes de puerta y aula

> **Actualización DEC-17, 2026-11-05:** la evidencia original de este archivo es histórica. En el cambio actual se rechaza crear y reemplazar horarios de aula; los registros anteriores permanecen consultables y no se modifican. La creación y versionado de horarios de ingreso se conserva. El contrato OpenAPI indica la restricción. La asociación histórica de horarios de aula a sesiones existentes se conserva; su adaptación para sesiones nuevas es una tarea posterior.
>
> Se verificó `tests/integration/structure-sch-03.test.ts` en PostgreSQL temporal aislado: 9 pruebas aprobadas, incluidas dos nuevas de DEC-17. Ambas pruebas nuevas fallaron previamente porque el sistema aceptaba la creación y el reemplazo. El módulo se reejecutó tras ajustar la validación del contrato. Una revisión independiente del cambio no encontró bloqueos; examinó código y pruebas sin repetirlas. No se ejecutaron pruebas de la maqueta ni se tocó la base de datos del proyecto.

## 1. Identificación y Requisitos
- **Tarea:** `T-SCH-03`
- **Requisito Funcional:** `RF-SCH-03`
- **Bloque:** 02 — Estructura Escolar
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Independencia Puerta (`GATE`) y Aula (`CLASS`):**
   - Puerta aplica a nivel de turno (`scopeType: 'SHIFT'`) con modo de puntualidad `AT_ARRIVAL`.
   - Aula aplica a nivel de sección anual (`scopeType: 'SECTION'`) con modo de puntualidad `ROLL_CALL`.
   - Se demostró que ni puerta exige registro de aula ni aula exige registro de puerta.
2. **Umbrales Estrictos de Tiempo:**
   - Se valida que `openTime < lateFrom <= closeTime` tanto a nivel de DTO Zod como a nivel de base de datos con constraint `chk_schedule_times`.
   - Horarios invertidos o con tiempos iguales son rechazados con `ValidationError`.
3. **Versionado hacia el Futuro (`supersedeSchedule`):**
   - Al modificar un horario en vigencia, se crea un nuevo registro con `version = version + 1` y fecha de inicio futura.
   - El horario anterior se cierra automáticamente asignándole `effective_to = (effectiveFrom - 1 día)` y estado `SUPERSEDED`.
   - Jamás se altera ni se recalcula la historia pasada; la trazabilidad queda preservada en auditoría (`SCHEDULE_SUPERSEDED`).
4. **Concurrencia Optimista y Autorización:**
   - `supersedeSchedule` exige `expectedVersion`; cualquier desfasaje falla con `ConflictError`.
   - Solo usuarios con rol activo `ADMIN` pueden gestionar o versionar horarios; otros roles son rechazados con `ForbiddenError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/structure-sch-03.test.ts`
- **Casos Probados:**
  - `TC-SCH-03-P`:
    - Creación de horario GATE para Turno Mañana (`07:00:00`, `07:45:00`, `08:30:00`, `AT_ARRIVAL`).
    - Creación de horario CLASS para Sección 1.° A (`07:50:00`, `08:00:00`, `08:30:00`, `ROLL_CALL`).
    - Creación de horario GATE para Turno Tarde Secundaria (`12:30:00`, `13:00:00`, `13:45:00`, `AT_ARRIVAL`).
    - Creación de horario CLASS para Sección 3.° B Secundaria (`13:00:00`, `13:15:00`, `13:45:00`, `ROLL_CALL`).
    - Recuperación puntual (`getSchedule`) y listado filtrado (`listSchedules` por contexto).
    - Reemplazo hacia el futuro (`supersedeSchedule`) incrementando versión a 2, cerrando el anterior en el día previo y manteniendo intacta la historia.
  - `TC-SCH-03-N`:
    - Rechazo de orden invertido de horas (`openTime >= lateFrom` o `lateFrom > closeTime`) con `ValidationError`.
    - Rechazo de inconsistencia contextual (GATE con ROLL_CALL o CLASS con SHIFT) con `ValidationError`.
    - Rechazo si el `scopeId` no existe en la base de datos con `NotFoundError`.
    - Rechazo por desfasaje de concurrencia optimista (`expectedVersion` desactualizado) con `ConflictError`.
    - Rechazo de vigencia retroactiva o coincidente con el inicio actual con `ValidationError`.
    - Rechazo a usuarios no administradores (ej. docente) con `ForbiddenError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 93
- **Pruebas nuevas:** 7
- **Total acumulado:** 100
- **Archivos de pruebas pasando:** 11 / 11 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/008_schedules_schema.sql` (Migración de tabla `app.schedules`, checks de integridad y permisos)
- `db/migrations/008_schedules_schema.down.sql` (Script de rollback)
- `src/server/contracts/dtos/structure.ts` (DTOs y esquemas Zod para horarios)
- `src/server/structure/structure_service.ts` (Métodos `createSchedule`, `getSchedule`, `listSchedules`, `supersedeSchedule`)
- `tests/integration/structure-sch-03.test.ts` (Suite de pruebas de integración)
- `odd/tasks/estructura-escolar-v3.md` (Actualización de avance de tareas)
- `control/estado_implementacion.md` (Estado formal de tareas)
