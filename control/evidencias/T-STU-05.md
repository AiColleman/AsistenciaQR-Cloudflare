# Evidencia de Implementación — T-STU-05: Commit de importación masiva

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-05`
- **Requisito Funcional:** `RF-STU-05`
- **Bloque:** 03 — Estudiantes y Matrícula
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Confirmación Atómica y Mutación Efectiva en el Padrón:**
   - La operación [`commitImport`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/students/import_service.ts#L415) aplica de forma atómica dentro de una única transacción las filas clasificadas en el preview.
   - Filas `CREATE`: insertan estudiantes con `status = 'ACTIVE'`, `version = 1`.
   - Filas `UPDATE`: actualizan campos maestros e incrementan la versión del estudiante.
   - Filas `REJECT`: permanecen inmutadas y no se insertan en `app.students`; tampoco desaparecen del informe, cumpliendo con docs/09.
2. **Idempotencia Estricta en Reintentos de Commit:**
   - Un segundo llamado a `commitImport` con el mismo `jobId` detecta el estado `COMMITTED` y retorna el informe reproducible idéntico sin duplicar alumnos en la base de datos ni provocar errores 500.
3. **Selección Explícita de Filas (`selectedRowKeys`):**
   - Soporte para confirmación parcial autorizada: las filas no incluidas en la selección se marcan explícitamente como `SKIPPED` y no mutan el padrón.
4. **Protección Concurrente y Detección de Desincronización desde el Preview:**
   - Si entre la previsualización y la confirmación otro administrador modificó o alteró la versión del estudiante, la operación detecta el conflicto y aborta con `ConflictError`, impidiendo sobrescritura ciega de cambios recientes.
5. **Aislamiento Multitenant y Control de Roles:**
   - Solo un administrador vigente con rol `ADMIN` en la institución puede ejecutar el commit.
   - Intentar confirmar un job perteneciente a otra escuela resulta en `NotFoundError`, impidiendo acceso o mutaciones cruzadas.
6. **Auditoría Append-Only Inmutable:**
   - Se registra el evento `IMPORT_COMMITTED` en `app.audit_events` con el resumen de altas, cambios, omisiones y rechazos.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-05.test.ts`
- **Casos Probados:**
  - `TC-STU-05-P`:
    - Commit aplicando altas (`CREATE`) y modificaciones (`UPDATE`), conservando rechazados e idempotencia total en reintentos.
    - Selección explícita de filas marcando las no seleccionadas como `SKIPPED`.
  - `TC-STU-05-N`:
    - Detección de desfasaje concurrente si los datos del estudiante cambiaron desde el preview con `ConflictError`.
    - Rechazo de commit si el trabajo no existe con `NotFoundError`.
    - Rechazo de commit si el trabajo está en estado `CANCELLED` con `ValidationError`.
    - Rechazo de commit si el trabajo pertenece a otra escuela (aislamiento multitenant) con `NotFoundError`.
    - Rechazo de commit si el usuario no tiene rol `ADMIN` vigente con `ForbiddenError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 151
- **Pruebas nuevas:** 7
- **Total acumulado:** 158
- **Archivos de pruebas pasando:** 18 / 18 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/015_import_commit_schema.sql` (Migración agregando `committed_by`, `commit_summary` y `commit_status`)
- `db/migrations/015_import_commit_schema.down.sql` (Script de rollback)
- `src/server/students/import_service.ts` (Implementación de `commitImport` con concurrencia, idempotencia y selección explícita)
- `tests/integration/student-stu-05.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/estudiantes-matricula-v3.md` (Tracking ODD: 5/6 tareas completadas)
