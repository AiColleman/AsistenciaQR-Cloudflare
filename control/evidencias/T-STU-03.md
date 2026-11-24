# Evidencia de Implementación — T-STU-03: Matrícula histórica

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-03`
- **Requisito Funcional:** `RF-STU-03`
- **Bloque:** 03 — Estudiantes y Matrícula
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Pertenencia Efectiva con Rango Temporal (`app.enrollments`):**
   - Vinculación de estudiante a sección anual con `valid_from` y `valid_to`, garantizando historial auditable y trazable.
   - Exclusión de solapamiento transaccional: bloqueo pesimista `FOR UPDATE` que impide dobles matrículas activas simultáneas para el mismo estudiante en el año lectivo (`ConflictError`).
2. **Inmutabilidad de Asistencias Pasadas ("Cambio de sección futuro no mueve asistencias pasadas"):**
   - Al realizar un traslado (`changeEnrollment`), la matrícula previa se cierra exactamente el día anterior a la fecha efectiva (`valid_to = effectiveDate - 1 day`) con estado `TRANSFERRED` y versión incrementada.
   - La nueva matrícula inicia formalmente en `effectiveDate` con estado `ACTIVE` en la nueva sección.
   - Verificado con resolución temporal (`getEnrollmentAtDate`):
     - Para cualquier fecha pasada (ej. `2026-04-10`), el estudiante pertenece a la sección original 1.° A.
     - Para fechas posteriores al traslado (ej. `2026-05-10`), el estudiante pertenece a la nueva sección 1.° B.
     - Los registros pasados de aula no sufren ninguna alteración, garantizando la inmutabilidad histórica legal y pedagógica.
3. **Validaciones de Consistencia Escolar:**
   - Prohibición de matricular a estudiantes inactivos (`ConflictError`).
   - Prohibición de matricular en años lectivos cerrados (`ConflictError`).
   - Rechazo de traslados a la misma sección actual (`ValidationError`).
   - Rechazo de fechas efectivas iguales o anteriores al inicio de la matrícula actual (`ValidationError`).
   - Control de concurrencia optimista (`expectedVersion`) en traslados para evitar carreras concurrentes.
4. **Seguridad y Control de Acceso:**
   - Operaciones de matrícula restringidas estrictamente a administradores vigentes (`ForbiddenError` ante intentos de rol docente u otros).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-03.test.ts`
- **Casos Probados:**
  - `TC-STU-03-P`:
    - Creación de matrícula inicial en Sección 1.° A (`createEnrollment`).
    - Consulta de sección en fecha vigente (`getEnrollmentAtDate`).
    - Traslado futuro a Sección 1.° B (`changeEnrollment`) cerrando la previa en `2026-04-30` e iniciando la nueva en `2026-05-01`.
    - Demostración de no alteración de pertenencia en fechas pasadas frente a futuras.
    - Historial completo cronológico con `listEnrollmentHistory`.
  - `TC-STU-03-N`:
    - Rechazo de matrícula con fechas solapadas para el mismo estudiante (`ConflictError`).
    - Rechazo de fechas invertidas (`validFrom > validTo`) con `ValidationError`.
    - Rechazo de cambio de sección con fecha efectiva anterior/igual a la actual (`ValidationError`).
    - Rechazo de cambio de sección con desfasaje de `expectedVersion` (`ConflictError`).
    - Rechazo de traslado a la misma sección actual (`ValidationError`).
    - Rechazo de matricular estudiante inactivo (`ConflictError`).
    - Rechazo de matricular en sección inexistente o de otro colegio (`NotFoundError`).
    - Rechazo de gestión de matrículas a cuentas sin rol ADMIN (`ForbiddenError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 134
- **Pruebas nuevas:** 9
- **Total acumulado:** 143
- **Archivos de pruebas pasando:** 16 / 16 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/013_enrollments_schema.sql` (Migración de tabla `app.enrollments`, índices y permisos)
- `db/migrations/013_enrollments_schema.down.sql` (Script de rollback)
- `src/server/contracts/dtos/student.ts` (DTOs y esquemas Zod de matrículas)
- `src/server/students/student_service.ts` (Métodos `createEnrollment`, `changeEnrollment`, `getEnrollmentAtDate`, `listEnrollmentHistory`)
- `tests/integration/student-stu-03.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/estudiantes-matricula-v3.md` (Tracking ODD: 3/6 tareas completadas)

---

## 6. Adaptación DEC-19 — Padrón de asistencia por año y sección (2026-11-23)

- **Estado:** `DONE` (adaptación DEC-19 verificada en PostgreSQL real).
- **Alcance implementado:**
  - Migración `db/migrations/047_enrollment_roster_integrity.sql` (y `.down.sql`): índice único parcial `uq_enrollments_single_open_active`, índice de consulta `idx_enrollments_roster_lookup`, y trigger PostgreSQL `trg_enrollments_no_overlap` (`ERRCODE = '23P01'`) con bloqueo `pg_advisory_xact_lock` que impide solapamientos concurrentes en base de datos.
  - Consulta administrativa del padrón `StudentService.listRoster` (año lectivo, nivel, grado, sección, turno, búsqueda, cursor y `totalCount`), excluyendo estudiantes desactivados en años abiertos y conservando consulta histórica en años cerrados (`CLOSED`).
  - Exclusión de estudiantes desactivados (`stu.status = 'ACTIVE'`) y respeto de vigencias y transiciones futuras (`e.status IN ('ACTIVE', 'TRANSFERRED')`) en padrones nuevos de puerta (`src/server/gate/gate_service.ts`) y aula (`src/server/classroom/classroom_service.ts`), conservando intactos los padrones ya fijados.
  - Protección contra cambios silenciosos sobre padrones ya fijados (`findFixedRosterConflict`), validación de límites del año lectivo, bloqueo de cambios en año cerrado y rechazo de extensión silenciosa de `valid_to` acotado.
  - Autorización por objeto en `getEnrollmentAtDate` y `listEnrollmentHistory` (`assertStudentReadAccess`: apoderado limitado a estudiantes con vínculo activo verificado) y acotación de `getEnrollmentAtDate` al rango del año lectivo.
- **Pruebas ejecutadas (separadas por categoría):**
  - **Nuevas y del módulo (`T-STU-03`):** `npx vitest run tests/integration/student-stu-03.test.ts` — RED observado inicialmente (5 fallos antes de implementar), luego 15/15 PASS, y tras incorporar las 3 correcciones del verificador independiente: **16/16 PASS** (PostgreSQL real con datos sintéticos).
  - **Regresiones seleccionadas de módulos compartidos:** `npx vitest run tests/integration/student-transaction.test.ts tests/integration/classroom-cla-01.test.ts tests/integration/gate-gat-01.test.ts` — **22/22 PASS** (4 transaccionales, 9 aula, 9 puerta; se añadió limpieza de `app.calendar_days` en `beforeEach` de los fixtures de aula/puerta por la migración `046`).
  - **Tipos:** `npm run typecheck` — PASS (0 errores).
  - **Verificación independiente (riesgo elementos 1–4):** detectó 3 hallazgos reales en PostgreSQL (desaparición temporal de alumnos con cambio futuro en puerta/aula, extensión silenciosa de `valid_to` acotado y fuga entre años cerrados en `getEnrollmentAtDate`) + nota de formato de fechas local. Corregidos todos; revalidación puntual del verificador independiente: `tests/integration/student-stu-03.test.ts -t "conserva al estudiante en puerta y aula"` **1 PASS / 15 omitidas** + 3/3 sondas aisladas en PostgreSQL **PASS**. Veredicto final: **PASS**.
- **No ejecutado:** pruebas de frontend (prohibidas por instrucción del propietario) y suite global completa.
- **Riesgo:** elementos 1–4 (migración y datos `047`, autorización por objeto, contratos/consultas compartidas de puerta/aula/estudiantes y concurrencia transaccional). Próximo ID elegible: `T-UX-06-I`.
