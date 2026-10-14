# Evidencia de Implementación — T-STU-04: Preview de importación masiva

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-04`
- **Requisito Funcional:** `RF-STU-04`
- **Bloque:** 03 — Estudiantes y Matrícula
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Flujo de Importación por Etapas sin Mutación Inicial:**
   - La fase de vista previa ([previewImport](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/students/import_service.ts#L108)) analiza el archivo fila por fila y almacena la propuesta en `app.import_jobs` y `app.import_rows`.
   - Constatado en pruebas con PostgreSQL real: durante el preview la tabla `app.students` no sufre ninguna alteración (cero mutaciones destructivas ni inserciones prematuras).
2. **Sanitización contra Inyección de Fórmulas y Macros (CSV Injection):**
   - Escaneo determinista contra celdas que comiencen con caracteres ejecutables de hojas de cálculo (`=`, `+`, `@`, `|`, `%`, `cmd|`, `dde|`).
   - Cualquier archivo con fórmulas activas es rechazado de inmediato con `ValidationError`, neutralizando vectores de ejecución de código en estaciones administrativas.
3. **Validación Fila por Fila y Cruce con Base de Datos:**
   - Clasificación precisa de cada registro:
     - `CREATE`: Estudiante nuevo no existente previamente en el colegio.
     - `UPDATE`: Estudiante ya registrado en la institución (identificado por código), asociando el `existingStudentId` y versión actual para control concurrente.
     - `REJECT`: Fila rechazada con motivo explícito legible (código duplicado en el mismo archivo, código malformado, o nombres incompletos).
4. **Ticket de Carga Temporal y Límites Operativos:**
   - Generación de tickets seguros con expiración (`createUploadTicket`) acotados a 15 minutos.
   - Límites operativos normativos respetados: máximo 10 MB y 5 000 filas por archivo.
5. **Seguridad y Control de Acceso:**
   - La subida, generación y consulta de previsualizaciones de importación están reservadas exclusivamente al rol `ADMIN` (`ForbiddenError` ante intentos de otros roles).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-04.test.ts`
- **Casos Probados:**
  - `TC-STU-04-P`:
    - Generación de ticket de carga temporal (`createUploadTicket`).
    - Procesamiento de archivo CSV con 7 filas clasificando altas (`CREATE`), modificaciones (`UPDATE`) y rechazos (`REJECT`).
    - Verificación de no-mutación en la tabla del padrón (`app.students`).
    - Consulta reproducible e idempotente del informe mediante `getImport`.
  - `TC-STU-04-N`:
    - Rechazo de archivo con inyección de fórmula/DDE maliciosa con `ValidationError`.
    - Rechazo de archivo con fórmulas que comiencen con `@` o `+` con `ValidationError`.
    - Rechazo de plantilla con encabezados obligatorios faltantes con `ValidationError`.
    - Rechazo de archivo vacío con `ValidationError`.
    - Rechazo de archivo que supere el tamaño máximo de 10 MB con `ValidationError`.
    - Rechazo de operaciones de importación a usuarios sin rol ADMIN con `ForbiddenError`.
    - Rechazo de consulta de trabajo inexistente con `NotFoundError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 143
- **Pruebas nuevas:** 8
- **Total acumulado:** 151
- **Archivos de pruebas pasando:** 17 / 17 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/014_import_jobs_schema.sql` (Migración de tablas `app.import_jobs` y `app.import_rows`)
- `db/migrations/014_import_jobs_schema.down.sql` (Script de rollback)
- `src/server/students/import_service.ts` (Servicio `ImportService` con `createUploadTicket`, `previewImport`, `getImport`)
- `tests/integration/student-stu-04.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/estudiantes-matricula-v3.md` (Tracking ODD: 4/6 tareas completadas)
