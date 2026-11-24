# Evidencia de Implementación — T-STU-04: Preview de importación del padrón (DEC-19)

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-04`
- **Requisito Funcional:** `RF-STU-04` (adaptación DEC-19 / ADR-16)
- **Bloque:** 03 — Estudiantes y Padrón de Asistencia
- **Fecha de Verificación:** 2026-11-23
- **Ambiente:** PostgreSQL real (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Vista previa integrada del padrón (`ROSTER`) sin mutación:**
   - Migración [`048_roster_import_dec19.sql`](../../db/migrations/048_roster_import_dec19.sql) aplicada (`npm run db:migrate`): habilita `kind = 'ROSTER'`, acciones `MATCH` y `DIFF`, y columnas `academic_year_id`, `effective_date`, `column_mapping`, `matched_rows`, `diff_rows` y `section_totals`. Rollback seguro en [`048_roster_import_dec19.down.sql`](../../db/migrations/048_roster_import_dec19.down.sql).
   - [`previewImport`](../../src/server/students/import_service.ts) valida identidad + sección anual por fila con mapeo de columnas configurable, clasifica en `CREATE`, `MATCH`, `DIFF` (`SECTION_DIFF`, `IDENTITY_UPDATE`, `BOTH`) y `REJECT`, calcula totales por sección y persiste el reporte reproducible en `app.import_jobs`/`app.import_rows` sin mutar `app.students` ni `app.enrollments`.
2. **Parseo seguro CSV UTF-8 y XLSX sin macros/fórmulas:**
   - [`spreadsheet_parser.ts`](../../src/server/students/spreadsheet_parser.ts) soporta CSV (`,` y `;` detectado sin comillas) y XLSX real en Node puro (`node:zlib`) sin dependencias externas.
   - Rechaza `.xlsm`/`.xlsb`/ejecutables, `xl/vbaProject.bin`, `xl/calcChain.xml`, vínculos externos, fórmulas XML (`<f>`, `<x:f>`, `<f/>`), fórmulas CSV (`=`, `+`, `-`, `@`, `|`, `%`, `cmd|`, `dde|`, `powershell`), bombas ZIP (`MAX_ZIP_ENTRIES=500`, `MAX_UNCOMPRESSED_BYTES=25MB`, `maxOutputLength`) y referencias de columna fuera de rango (`XFD`).
3. **Protección de integridad y seguridad multi-colegio:**
   - Exige rol `ADMIN` vigente en `schoolId`; rechaza años lectivos cerrados (`ConflictError`) o de otro colegio (`NotFoundError`), fechas calendario inválidas, secciones desconocidas o ambiguas sin turno, desajuste de turno, estudiantes desactivados localmente, códigos/documentos duplicados en archivo o en la institución, y diferencias de sección que afecten días con padrón ya fijado (`app.gate_expected` / `app.class_roster`).

---

## 3. Verificaciones Ejecutadas
- `npm run db:migrate` → **PASS** (`048_roster_import_dec19` aplicada).
- `npx vitest run tests/integration/student-stu-04.test.ts` → **13 / 13 PASS** (8 casos base + 5 casos nuevos DEC-19: clasificación `ROSTER`, XLSX real + rechazo de `vbaProject.bin`/fórmulas XML, año cerrado/ajeno/macros, protección de `gate_expected` fijado, hardening de fórmulas con `-`, fecha `2026-02-30`, código >100 chars y DNI duplicado).
- Regresión enfocada `npx vitest run tests/integration/student-stu-05.test.ts` → **7 / 7 PASS**.
- `npm run typecheck` (`tsc --noEmit`) → **PASS** (0 errores).
- Revisión independiente de seguridad y contrato (subagente solo lectura `research`): detectó 11 hallazgos (ZIP bomb, celdas XLSX `<c/>` autocerradas, inyección `-`, `<f/>`/namespace, ambigüedad de sección, `row_key > 100`, unicidad de DNI, `colIdx`, fecha calendario, `.down.sql`, `NaN byteSize`), todos corregidos y reverificados con veredicto **PASS**.
- Pruebas de frontend: **no aplicables / omitidas** por instrucción explícita del propietario.

---

## 4. Artefactos
- [`db/migrations/048_roster_import_dec19.sql`](../../db/migrations/048_roster_import_dec19.sql)
- [`db/migrations/048_roster_import_dec19.down.sql`](../../db/migrations/048_roster_import_dec19.down.sql)
- [`src/server/students/spreadsheet_parser.ts`](../../src/server/students/spreadsheet_parser.ts)
- [`src/server/students/import_service.ts`](../../src/server/students/import_service.ts)
- [`tests/integration/student-stu-04.test.ts`](../../tests/integration/student-stu-04.test.ts)
- [`control/estado_implementacion.md`](../estado_implementacion.md) (`T-STU-04` → `DONE`)
- [`odd/tasks/estudiantes-matricula-v3.md`](../../odd/tasks/estudiantes-matricula-v3.md)

**Próxima tarea elegible:** `T-STU-05` — Commit de importación (DEC-19).
