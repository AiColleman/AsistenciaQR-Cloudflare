# Evidencia de Implementación — T-FAM-01: Vínculos verificados y gestión de apoderados

## 1. Identificación y Requisitos
- **Tarea:** `T-FAM-01`
- **Requisito Funcional:** `RF-FAM-01`
- **Bloque:** 04 — Familias y Apoderados
- **Commit:** `920b783`
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Verificación Formal y Potestad Administrativa:**
   - De acuerdo con `docs/03` y `docs/09`, saber el nombre, DNI o código del estudiante **NO** autoriza vínculo ni crea acceso familiar.
   - La creación de apoderados (`createGuardian`), actualización (`updateGuardian`), asociación (`createGuardianLink`) y revocación (`revokeGuardianLink`) son potestad exclusiva de usuarios con rol `ADMIN`.
2. **Soporte para Múltiples Hijos y Múltiples Apoderados por Alumno:**
   - Un apoderado puede representar legítimamente a múltiples hijos/estudiantes simultáneos (`listGuardianLinks` por `guardianId`).
   - Un estudiante puede tener múltiples apoderados válidos (madre, padre, tutor legal) con vigencias activas concurrentes.
3. **Control de Vigencias Temporales y Tipos de Relación:**
   - Se validan formalmente los tipos de relación (`MOTHER`, `FATHER`, `LEGAL_GUARDIAN`, `OTHER`) y flags de contacto primario (`isPrimaryContact`) y autorización de recojo (`isAuthorizedPickup`).
   - Rango temporal consistente: `validFrom <= validTo`. Si `validFrom > validTo`, se rechaza con `ValidationError`.
4. **Revocación Auditada y Concurrencia Optimista:**
   - `revokeGuardianLink` exige motivo formal explícito (mínimo 10 caracteres).
   - Control de versión optimista (`expectedVersion`): si la versión del vínculo no coincide, se rechaza con `ConflictError`.
   - El estado cambia a `REVOKED` y se actualiza `valid_to` a la fecha actual si estaba abierta.
5. **Auditoría Append-Only Inmutable:**
   - Se registran eventos inmutables en `app.audit_events`: `GUARDIAN_CREATED`, `GUARDIAN_UPDATED`, `GUARDIAN_LINK_CREATED`, `GUARDIAN_LINK_REVOKED`.
6. **Aislamiento Multitenant:**
   - Se verifica rigurosamente que apoderados y estudiantes pertenezcan a la misma institución (`school_id`). Intentos con identidades de otra escuela son rechazados con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/family-fam-01.test.ts`
- **Casos Probados:**
  - `TC-FAM-01-P`:
    - Creación de apoderados institucionales.
    - Registro de vínculos verificados alumno-apoderado con parentescos `FATHER` y `MOTHER`.
    - Consulta de múltiples hijos desde la vista del apoderado.
    - Consulta de múltiples apoderados válidos desde la vista del estudiante.
    - Revocación formal auditada con motivo de cambio de custodia legal.
  - `TC-FAM-01-N`:
    - Demostración de que conocer DNI/código no genera vínculo ni permite acceso.
    - Rechazo de creación de vínculo con estudiante o apoderado inexistente (`NotFoundError`).
    - Rechazo de rango de fechas invertido (`validFrom > validTo`) con `ValidationError`.
    - Rechazo de revocación con motivo insuficiente (< 10 caracteres) con `ValidationError`.
    - Rechazo de revocación ante desfasaje de versión concurrente con `ConflictError`.
    - Rechazo de operaciones a usuarios sin rol `ADMIN` con `ForbiddenError`.
    - Rechazo de vinculación entre estudiantes y apoderados de diferentes colegios con `NotFoundError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 167
- **Pruebas nuevas:** 8
- **Total acumulado:** 175
- **Archivos de pruebas pasando:** 20 / 20 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/017_guardians_schema.sql` (Migración de tablas `app.guardians` y `app.guardian_student_links`)
- `db/migrations/017_guardians_schema.down.sql` (Script de rollback de migración 017)
- `src/server/families/family_service.ts` (Implementación de `FamilyService` con gestión de apoderados y vínculos)
- `tests/integration/family-fam-01.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/familias-apoderados-v3.md` (Tracking ODD: T-FAM-01 completada, 1/2)
