# Evidencia de Implementación — T-CLA-01: Sesiones diarias esperadas en aula

> **Actualización DEC-17, 2026-11-05:** al listar y materializar nuevas sesiones de aula ya no se les adjunta un horario de aula anterior. Las sesiones existentes conservan sus referencias históricas. Una nueva verificación en PostgreSQL temporal comprobó una sola lista por sección y día sin horario adjunto; falló antes del cambio y luego el módulo `classroom-cla-01.test.ts` aprobó sus 8 pruebas. Revisión independiente de código sin bloqueos y sin reejecutar pruebas. Las rutas de inicio de sesión y materialización desde supervisión requieren adaptaciones separadas. No se ejecutaron pruebas de la maqueta ni se usó la base de datos del proyecto.

> **Actualización DEC-18, 2026-11-05:** el padrón distingue la sesión pendiente del estudiante «No registrado» en una sesión cerrada. Conserva resultados anteriores y prioriza una presencia confirmada o una revisión activa sobre la marca de exención del padrón. La prueba nueva falló antes del ajuste; tras corregir un caso de precedencia detectado por revisión independiente, el módulo `classroom-cla-01.test.ts` pasó 9/9 en PostgreSQL temporal aislado. El primer intento de suite falló por limpieza incompleta del fixture y se corrigió; no se usó la base del proyecto ni se probaron maquetas. Supervisión, familia, correcciones y reportes siguen pendientes.

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-01`
- **Requisito Funcional:** `RF-CLA-01` (docs/00, docs/06, docs/07, docs/20, backlog/00)
- **Bloque:** 07 — Control de Asistencia en Aula (Inicio de Bloque)
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Identificación Estricta del Grupo por Sección Anual:**
   - La unidad de control en aula es exclusivamente la tupla `(school_id, section_id, school_day)`.
   - Ni el salón físico ni la asignatura/materia identifican la sesión.
   - En base de datos, la unicidad está respaldada por `uq_class_sessions_school_section_day UNIQUE (school_id, section_id, school_day)` en `app.class_sessions`.
2. **Padrón Inmutable Esperado (`class_roster`):**
   - Al materializarse la sesión planificada (`PLANNED`), se fija un snapshot inmutable de los estudiantes matriculados activos en la sección para el año escolar lectivo.
   - Cada registro del padrón (`app.class_roster`) almacena el estado de matrícula (`enrollment_status`), el indicador de exención (`is_exempt`) y el motivo de exención (`exemption_reason`).
3. **Criterio Negativo Estricto (Regla Normada):**
   - Una sesión no iniciada (`PLANNED`) o incompleta JAMÁS se visualiza ni se materializa como una lista de ausentes.
   - Las consultas a `getClassSession` y `getClassRoster` retornan los estudiantes en su padrón base sin crear registros espurios en `app.class_entries`.
4. **Restricción de Roles y Seguridad Multitenant:**
   - Un docente (`TEACHER`) únicamente puede listar y consultar las sesiones y nóminas de las secciones donde posee una asignación de personal vigente (`app.section_staff_assignments` con rol 'TUTOR', 'FIRST_REGISTRAR' o 'SUBSTITUTE').
   - Los intentos de consulta de secciones no asignadas se rechazan con `ForbiddenError`.
   - Los administradores (`ADMIN`) pueden supervisar y listar todas las secciones del colegio.
   - Roles no autorizados (como apoderados `GUARDIAN`) son rechazados de inmediato con `ForbiddenError`.
5. **Independencia Puerta-Aula:**
   - Las sesiones de aula se planifican y consultan de forma autónoma sin depender de ni exigir registros en `app.gate_entries`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/classroom-cla-01.test.ts`
- **Casos Probados:**
  - `TC-CLA-01-P`:
    - Docente lista exclusivamente sus secciones asignadas en estado `PLANNED` y `ADMIN` lista todas las secciones de la institución.
    - Consulta del padrón esperado inmutable (`class_roster`) identificando estudiantes activos y estado de exención.
    - Obtención del detalle completo de una sesión por su ID (`getClassSession`).
  - `TC-CLA-01-N`:
    - REGLA CRÍTICA NORMADA: Sesión no iniciada (`PLANNED`) jamás crea registros de ausencias (`app.class_entries` se verifica vacío en base de datos).
    - Rechazo con `ForbiddenError` si docente ajeno intenta consultar el padrón de una sección no asignada.
    - Rechazo con `ForbiddenError` si rol no autorizado (apoderado) intenta listar o consultar sesiones de aula.
    - Rechazo con `NotFoundError` si se solicita una sesión inexistente.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 263
- **Pruebas nuevas:** 7
- **Total acumulado:** 270
- **Archivos de pruebas pasando:** 32 / 32 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/027_class_sessions_schema.sql` (Tablas `app.class_sessions` y `app.class_roster` con constraints e índices)
- `db/migrations/027_class_sessions_schema.down.sql` (Rollback de migración 027)
- `src/server/contracts/dtos/classroom.ts` (DTOs y esquemas Zod de sesiones de aula y nóminas)
- `src/server/classroom/classroom_service.ts` (Implementación de `ClassroomService`: `listClassSessions`, `getClassSession`, `getClassRoster`)
- `tests/integration/classroom-cla-01.test.ts` (Suite completa de integración de T-CLA-01)
- `odd/tasks/control-asistencia-aula-v3.md` (Documento ODD de Bloque 07)
- `control/evidencias/T-CLA-01.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
