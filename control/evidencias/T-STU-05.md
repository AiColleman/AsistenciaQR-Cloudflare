# Evidencia de Implementación — T-STU-05: Commit de importación del padrón (DEC-19)

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-05`
- **Requisito Funcional:** `RF-STU-05` (adaptación DEC-19 / ADR-16)
- **Bloque:** 03 — Estudiantes y Padrón de Asistencia
- **Fecha de Verificación:** 2026-11-23
- **Ambiente:** PostgreSQL real (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Confirmación atómica de identidad + asignación anual (`ROSTER`):**
   - [`commitImport`](../../src/server/students/import_service.ts) bloquea el trabajo (`FOR UPDATE`) y adquiere bloqueos preventivos deterministas por código de estudiante (`pg_advisory_xact_lock` ordenados alfabéticamente) dentro de una única transacción PostgreSQL.
   - `CREATE`: crea estudiante + asignación anual `ACTIVE` en el mismo commit (o enlaza estudiante existente activo sin asignación anual previa), conservando `document_type` existente cuando el archivo lo omite y validando unicidad de documento.
   - `MATCH`: verifica versión vigente de estudiante y asignación sin duplicar registros ni alterar versiones.
   - `DIFF`: actualiza identidad (`IDENTITY_UPDATE`), aplica cambio de sección con cierre `TRANSFERRED` el día anterior y nueva vigencia `ACTIVE` desde `effectiveDate` (`SECTION_DIFF`), o ambos (`BOTH`), protegiendo jornadas ya fijadas (`app.gate_expected` / `app.class_roster`).
   - `REJECT`: se conserva en el informe auditable y nunca muta el padrón. Los estudiantes ausentes del archivo conservan su estado y asignación actual sin bajas automáticas.
2. **Idempotencia estricta y revalidación transaccional:**
   - Reintentar la confirmación (incluso en paralelo mediante doble commit concurrente) serializa sobre `app.import_jobs FOR UPDATE` y devuelve el `commit_summary` guardado sin duplicar alumnos ni asignaciones.
   - Reintentar con una `selectedRowKeys` distinta a la ya confirmada devuelve `ConflictError`.
   - Revalida dentro de la transacción: rol `ADMIN` vigente, año lectivo no cerrado (`FOR SHARE`), existencia de sección, versiones concurrentes, unicidad de documento y padrones fijados desde la vista previa; ante cualquier conflicto revierte atómicamente todo el lote.
3. **Selección explícita de filas:**
   - Permite confirmar solo las filas válidas seleccionadas (`SKIPPED` para no seleccionadas); rechaza con `ValidationError` selecciones vacías, filas desconocidas o filas `REJECT`.

---

## 3. Verificaciones Ejecutadas
- `npx vitest run tests/integration/student-stu-05.test.ts` → **11 / 11 PASS** (7 casos base + 4 casos DEC-19: `ROSTER` completo con `CREATE`/`MATCH`/`DIFF`/`REJECT`/ausentes + reimportación 100 % `MATCH`, doble confirmación concurrente + selección parcial, rollback atómico ante padrón fijado y cierre de año entre preview y commit, conservación de `CE` + rechazo de selección inválida o contradictoria).
- Regresión enfocada `npx vitest run tests/integration/student-stu-04.test.ts` → **13 / 13 PASS**.
- `npm run typecheck` (`tsc --noEmit`) → **PASS** (0 errores).
- Verificación independiente de concurrencia, atomicidad y seguridad (subagente solo lectura `research`): detectó 5 hallazgos (conservación de `document_type`/`document_number`, validación de `selectedRowKeys` inválidas/vacías, mapeo `22001` y orden `COMMIT`/`ROLLBACK`, conflicto por `selectedRowKeys` distinta en reintento, filtros `school_id`/`student_id`/`academic_year_id` de defensa en profundidad), todos corregidos y reverificados con veredicto **PASS**.
- Pruebas de frontend: **no aplicables / omitidas** por instrucción explícita del propietario.

---

## 4. Artefactos
- [`src/server/students/import_service.ts`](../../src/server/students/import_service.ts)
- [`tests/integration/student-stu-05.test.ts`](../../tests/integration/student-stu-05.test.ts)
- [`control/estado_implementacion.md`](../estado_implementacion.md) (`T-STU-05` → `DONE`)
- [`odd/tasks/estudiantes-matricula-v3.md`](../../odd/tasks/estudiantes-matricula-v3.md)

**Próxima tarea elegible:** `T-UX-07-I` — Integrar y validar Importación y revisión por fila (`ST-07`).
