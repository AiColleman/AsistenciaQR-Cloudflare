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
