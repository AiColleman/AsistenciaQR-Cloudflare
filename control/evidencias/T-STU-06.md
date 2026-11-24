# Evidencia de Implementación — T-STU-06: Cierre del año de asistencia (DEC-19)

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-06`
- **Requisito Funcional:** `RF-STU-06` (adaptación DEC-19 / ADR-16)
- **Bloque:** 03 — Estudiantes y Padrón de Asistencia
- **Fecha de Verificación:** 2026-11-23
- **Ambiente:** PostgreSQL real (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Cierre del año con control de versión, motivo y autorización por objeto:**
   - [`closeYear`](../../src/server/students/promotion_service.ts) revalida cuenta activa (`app.accounts.active = TRUE`) y rol `ADMIN` vigente dentro de la transacción, exige motivo de 10 a 500 caracteres, bloquea el año lectivo con `FOR UPDATE` por `(school_id, id)`, valida `expectedVersion` (`ValidationError` si inválido, `ConflictError` `VERSION_CONFLICT` si obsoleto) y `status !== 'CLOSED'` (`YEAR_CLOSED`), incrementa `version` y registra auditoría `YEAR_CLOSED` append-only.
   - Ante cierres concurrentes con la misma `expectedVersion`, exactamente uno cierra el año y el segundo recibe `ConflictError`.
2. **Conservación de consulta histórica y bloqueo de escrituras en año cerrado:**
   - Tras cerrar el año 2025, `listRoster` y los padrones fijados en `app.gate_expected` permanecen intactos y consultables en modo histórico.
   - Se bloquean con `ConflictError` las modificaciones de configuración o padrón en el año cerrado (`updateYear`, `createStructure('SECTION')`, `createEnrollment`, `previewImport('ROSTER')`).
3. **Nuevo año incorporado por importación (DEC-19):**
   - El padrón del año 2026 se incorpora mediante `previewImport` + `commitImport` (`ROSTER`) sin alterar el padrón ni las asistencias del año cerrado 2025.

---

## 3. Verificaciones Ejecutadas
- `npx vitest run tests/integration/student-stu-06.test.ts` → **11 / 11 PASS** (9 casos base + 2 casos nuevos DEC-19: control de versión/concurrencia en `closeYear`, consulta histórica + bloqueo de escrituras en año cerrado + carga del año nuevo por importación).
- `npm run typecheck` (`tsc --noEmit`) → **PASS** (0 errores).
- Verificación independiente de seguridad y concurrencia (subagente solo lectura `research`): detectó la ausencia de `JOIN app.accounts ... a.active = TRUE` en la revalidación `ADMIN` dentro de la transacción, corregida en `assertAdmin` y `closeYear` y reverificada con veredicto **PASS**.
- Pruebas de frontend: **no aplicables / omitidas** por instrucción explícita del propietario.

---

## 4. Artefactos
- [`src/server/students/promotion_service.ts`](../../src/server/students/promotion_service.ts)
- [`tests/integration/student-stu-06.test.ts`](../../tests/integration/student-stu-06.test.ts)
- [`control/estado_implementacion.md`](../estado_implementacion.md) (`T-STU-06` → `DONE`)
- [`odd/tasks/estudiantes-matricula-v3.md`](../../odd/tasks/estudiantes-matricula-v3.md)

**Estado del backend Fase 1:** 100 % `DONE` (Bloque 03 completo con `T-STU-03` a `T-STU-06` adaptados a DEC-19).
