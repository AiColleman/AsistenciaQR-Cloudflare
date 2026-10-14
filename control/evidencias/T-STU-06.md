# Evidencia de Implementación — T-STU-06: Promoción y cierre anual

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-06`
- **Requisito Funcional:** `RF-STU-06`
- **Bloque:** 03 — Estudiantes y Matrícula
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Cierre Formal de Año Escolar sin Destrucción de Historia:**
   - La operación [`closeYear`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/students/promotion_service.ts#L101) valida motivo explícito (mínimo 10 caracteres) y actualiza el estado a `CLOSED`.
   - Se demostró que el año lectivo cerrado conserva toda su historia y asistencias pasadas intactas y consultables.
   - Intentar cerrar un año ya cerrado es rechazado con `ConflictError`.
2. **Simulación Previa de Promoción (Preview) sin Mutación Prematura:**
   - [`previewPromotion`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/students/promotion_service.ts#L170) procesa los mapeos entre secciones del año origen y del año destino (validando pertenencia institucional y temporal).
   - Identifica candidatos activos y clasifica cada estudiante en `PROMOTE` (promovido de grado/sección), `RETAIN` (retenido en la sección de destino configurada), `GRADUATE` o `UNMAPPED`.
   - Durante la simulación no se crean matrículas en el nuevo año ni se mutan las existentes.
3. **Confirmación Atómica de Promoción al Nuevo Año:**
   - [`commitPromotion`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/students/promotion_service.ts#L366) genera las nuevas matrículas en [app.enrollments](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/db/migrations/013_enrollments_schema.sql) vinculadas al año destino (`targetYearId`), con `valid_from = targetYear.start_date` y `status = 'ACTIVE'`.
   - **Regla no negociable:** Prohibido copiar asistencias o borrar el año anterior; las asistencias y matrículas del año anterior permanecen inmutadas en su ciclo original.
4. **Idempotencia Estricta en Reintentos de Promoción:**
   - Un segundo llamado a `commitPromotion` con el mismo `simulationId` detecta el estado `COMMITTED` y retorna el mismo resultado sin duplicar matrículas en el año destino.
5. **Aislamiento Multitenant y Seguridad de Roles:**
   - Todas las operaciones requieren rol `ADMIN` vigente en la institución. Operaciones cruzadas entre colegios o sin permisos son rechazadas con `NotFoundError` o `ForbiddenError`.
6. **Auditoría Append-Only Inmutable:**
   - Se registran eventos inmutables en [app.audit_events](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/db/migrations/001_initial_foundation.sql#L86): `YEAR_CLOSED`, `PROMOTION_PREVIEWED` y `PROMOTION_COMMITTED`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-06.test.ts`
- **Casos Probados:**
  - `TC-STU-06-P`:
    - Cierre anual del ciclo lectivo 2025.
    - Simulación previa con mapeo de sección y estudiante retenido.
    - Confirmación atómica de matrículas en el año 2026 sin tocar la historia de 2025.
    - Idempotencia total en reintento de commit sin duplicación de matrículas.
  - `TC-STU-06-N`:
    - Verificación explícita de que no se copian asistencias ni se elimina el año anterior al promover.
    - Rechazo de cierre si el motivo tiene menos de 10 caracteres con `ValidationError`.
    - Rechazo de cierre de año ya cerrado con `ConflictError`.
    - Rechazo de simulación con año origen y destino idénticos con `ValidationError`.
    - Rechazo de simulación con sección destino incompatible o de otro año con `ValidationError`.
    - Rechazo de commit con simulación inexistente con `NotFoundError`.
    - Rechazo de operaciones a usuarios sin rol ADMIN con `ForbiddenError`.
    - Rechazo de operaciones en años de otra escuela (aislamiento multitenant) con `NotFoundError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 158
- **Pruebas nuevas:** 9
- **Total acumulado:** 167
- **Archivos de pruebas pasando:** 19 / 19 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/016_promotions_schema.sql` (Migración de tabla `app.promotion_simulations`)
- `db/migrations/016_promotions_schema.down.sql` (Script de rollback)
- `src/server/students/promotion_service.ts` (Implementación de `PromotionService` con `closeYear`, `previewPromotion` y `commitPromotion`)
- `tests/integration/student-stu-06.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/estudiantes-matricula-v3.md` (Tracking ODD: 6/6 tareas completadas — BLOQUE 03 FINALIZADO)
