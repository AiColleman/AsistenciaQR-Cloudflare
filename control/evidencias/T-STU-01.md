# Evidencia de Implementación — T-STU-01: Gestión de estudiantes y padrón

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-01`
- **Requisito Funcional:** `RF-STU-01`
- **Bloque:** 03 — Estudiantes y Matrícula (Primera tarea del bloque)
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Padrón de Estudiantes con Identificador Único Institucional (`app.students`):**
   - Cada estudiante posee un código institucional único (`code`) por colegio (`uq_students_school_code`).
   - Documento nacional (DNI u otro) es opcional y no constituye la clave primaria ni sustituye la identidad interna institucional.
   - Aislamiento multi-tenancy demostrado: el mismo código de estudiante puede existir en instituciones diferentes sin colisión.
2. **Inmutabilidad Histórica y Prohibición de Borrado Destructivo:**
   - La desactivación de un estudiante (`deactivateStudent`) realiza un cambio de estado a `INACTIVE` (`chk_student_status`).
   - Jamás se ejecuta borrado físico (`DELETE`) en la base de datos para preservar de por vida el historial de asistencias y auditoría.
   - Tras la desactivación, las consultas históricas individuales (`getStudent`) y listados archivados (`status: 'INACTIVE'`) se mantienen accesibles para actores autorizados.
3. **Control de Concurrencia Optimista:**
   - Tanto la modificación (`updateStudent`) como la desactivación (`deactivateStudent`) exigen `expectedVersion`.
   - Cualquier intento de mutar un registro con versión obsoleta es rechazado inmediatamente con `ConflictError`.
4. **Trazabilidad y Auditoría Append-Only:**
   - Cada evento del ciclo de vida (`STUDENT_CREATED`, `STUDENT_UPDATED`, `STUDENT_DEACTIVATED`) se registra en `app.audit_events` con actor, motivo, versión y payload diferencial.
5. **Seguridad y Control de Acceso por Rol:**
   - Solo actores con rol institucional `ADMIN` vigente pueden registrar, editar o desactivar estudiantes en el padrón (`ForbiddenError` ante intentos de otros roles).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-01.test.ts`
- **Casos Probados:**
  - `TC-STU-01-P`:
    - Registro de estudiante (`createStudent`) con código institucional `EST-2026-001`, nombres, apellidos y DNI opcional.
    - Consulta individual por ID (`getStudent`) recuperando la ficha completa.
    - Listado paginado de estudiantes (`listStudents`) con cursor y límite.
    - Actualización con concurrencia optimista (`updateStudent`, versión 1 a 2) y motivo justificado.
    - Desactivación lógica (`deactivateStudent`, versión 2 a 3) conservando el registro histórico.
    - Consulta histórica de estudiante desactivado disponible mediante `getStudent` y filtro `INACTIVE`.
    - Eventos append-only constatados en `app.audit_events`.
    - Convivencia de códigos idénticos en colegios distintos sin conflicto.
    - Búsqueda por término (`search`) filtrando por código, nombres o número de documento.
  - `TC-STU-01-N`:
    - Rechazo de código duplicado en la misma institución con `ConflictError`.
    - Rechazo de actualización con desfasaje de versión optimista (`ConflictError`).
    - Rechazo de desactivación con desfasaje de versión optimista (`ConflictError`).
    - Rechazo de formato de código inválido con `ValidationError`.
    - Rechazo de motivo de edición o desactivación menor a 10 caracteres con `ValidationError`.
    - Rechazo de operaciones sobre estudiante inexistente con `NotFoundError`.
    - Rechazo de operaciones de mutación a cuentas sin rol ADMIN con `ForbiddenError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 116
- **Pruebas nuevas:** 10
- **Total acumulado:** 126
- **Archivos de pruebas pasando:** 14 / 14 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/011_students_schema.sql` (Migración de tabla `app.students`, índices y permisos)
- `db/migrations/011_students_schema.down.sql` (Script de reversión)
- `src/server/contracts/dtos/student.ts` (DTOs y esquemas Zod de estudiantes)
- `src/server/students/student_service.ts` (Servicio modular `StudentService`)
- `tests/integration/student-stu-01.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `odd/tasks/estudiantes-matricula-v3.md` (Documento ODD de Bloque 03)
- `control/estado_implementacion.md` (Control de estado de implementación)
