# Evidencia de Implementación — T-SCH-04: Calendario y suspensiones

## 1. Identificación y Requisitos
- **Tarea:** `T-SCH-04`
- **Requisito Funcional:** `RF-SCH-04`
- **Bloque:** 02 — Estructura Escolar
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Días Lectivos Ordinarios y Excepciones:**
   - Por defecto, el calendario resuelve lunes a viernes como lectivos ordinarios (`isSchoolDay: true`, `dayType: 'REGULAR'`) y fines de semana como no lectivos (`isSchoolDay: false`, `dayType: 'WEEKEND'`), además de consultar `app.calendar_days`.
   - Las excepciones se registran en `app.calendar_overrides` con motivos específicos obligatorios.
2. **Precedencia Explícita de Ámbitos:**
   - La resolución de excepciones sigue estrictamente el orden jerárquico:
     $$\text{SECTION (4)} > \text{SHIFT (3)} > \text{LEVEL (2)} > \text{SCHOOL (1)}$$
   - Se demostró que una excepción de nivel sección (ej. jornada de recuperación un sábado con `precedence: 4`) sobreescribe el fin de semana no lectivo a nivel escuela (`precedence: 1`) exclusivamente para dicha sección.
3. **Rechazo Obligatorio de Excepciones Contradictorias:**
   - Dos o más excepciones para la misma fecha en el mismo ámbito con igual precedencia que tengan valores contradictorios de `isSchoolDay` son rechazadas inmediatamente con `ConflictError`.
4. **Flujo de Reconciliación Administrativa:**
   - Cambios con impacto general utilizan el flujo de dos pasos: `previewCalendarReconciliation` (genera ID de preview con expiración y cálculo de impacto) y `commitCalendarReconciliation` (confirmación atómica con auditoría append-only `CALENDAR_RECONCILIATION_COMMITTED`).
   - Los días suspendidos conservan la historia y registros previos con motivo visible y no incrementan faltas automáticas (excluidos del denominador institucional).
5. **Revocación Auditada y Control de Versión Optimista:**
   - La operación `revokeCalendarOverride` revoca la excepción de forma auditada (`CALENDAR_OVERRIDE_REVOKED`), restaurando el estado lectivo regular del día bajo control de concurrencia optimista (`expectedVersion`).
6. **Seguridad y Autorización:**
   - Solo usuarios con rol vigente `ADMIN` pueden gestionar o revocar excepciones de calendario; otros roles son rechazados con `ForbiddenError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/structure-sch-04.test.ts`
- **Casos Probados:**
  - `TC-SCH-04-P`:
    - Consulta de semana lectiva regular base (lunes a viernes lectivos, fin de semana no lectivo).
    - Creación de suspensión institucional general (`SCHOOL`, `SUSPENSION`, precedencia 1).
    - Comprobación de que la consulta refleja el día suspendido con motivo visible.
    - Creación de jornada de nivelación sabatina para sección específica (`SECTION`, `MAKEUP_DAY`, precedencia 4) y demostración de que tiene prioridad sobre el colegio general.
    - Generación de preview de reconciliación (`previewCalendarReconciliation`) con expiración e impacto calculado.
    - Confirmación atómica de reconciliación (`commitCalendarReconciliation`).
    - Revocación de excepción (`revokeCalendarOverride`) y restitución del día lectivo ordinario.
  - `TC-SCH-04-N`:
    - Rechazo de excepciones contradictorias de igual precedencia en el mismo ámbito con `ConflictError`.
    - Rechazo de rango de fechas invertido (`startDate > endDate`) con `ValidationError`.
    - Rechazo de ámbito no SCHOOL sin `scopeId` o con `scopeId` inexistente con `NotFoundError` / `ValidationError`.
    - Rechazo de motivo < 10 caracteres con `ValidationError`.
    - Rechazo de commit con preview inexistente o expirado con `NotFoundError` / `ConflictError`.
    - Rechazo de operaciones de calendario a usuarios no administradores con `ForbiddenError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 100
- **Pruebas nuevas:** 7
- **Total acumulado:** 107
- **Archivos de pruebas pasando:** 12 / 12 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/009_calendar_schema.sql` (Migración de tablas `app.calendar_days`, `app.calendar_overrides`, `app.calendar_reconciliations` y permisos)
- `db/migrations/009_calendar_schema.down.sql` (Script de rollback)
- `src/server/contracts/dtos/structure.ts` (DTOs y esquemas Zod para calendario, overrides y reconciliaciones)
- `src/server/structure/structure_service.ts` (Métodos `getCalendar`, `createCalendarOverride`, `previewCalendarReconciliation`, `commitCalendarReconciliation`, `revokeCalendarOverride`)
- `tests/integration/structure-sch-04.test.ts` (Suite de pruebas de integración)
- `odd/tasks/estructura-escolar-v3.md` (Actualización de avance de tareas)
- `control/estado_implementacion.md` (Estado formal de tareas)
