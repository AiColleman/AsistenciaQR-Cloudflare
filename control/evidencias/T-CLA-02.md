# Evidencia de Implementación — T-CLA-02: Inicio exclusivo de sesión en aula

> **Actualización DEC-17, 2026-11-05:** iniciar una sesión ya no busca ni incorpora un horario histórico de aula si no tiene uno asignado. Una referencia ya existente se conserva. En PostgreSQL temporal aislado se ejecutaron dos verificaciones nuevas: inicio fuera del horario histórico sin asociarlo y conservación de una referencia previa; ambas aprobadas. La primera falló antes del cambio. También pasó la regresión enfocada de responsables concurrentes; el resto del módulo no se ejecutó. Revisión independiente de código sin bloqueos. La materialización desde supervisión sigue pendiente. Sin pruebas de maqueta ni uso de la base del proyecto.

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-02`
- **Requisito Funcional:** `RF-CLA-02` (y soporte a RF-CLA-01, docs/06, docs/12 y docs/13)
- **Bloque:** 07 — Control de Asistencia en Aula
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Inicio Atómico y Exclusivo de Sesión (`startClassSession`):**
   - El primer responsable autorizado (`TEACHER` con asignación activa en `app.section_staff_assignments` como 'TUTOR', 'FIRST_REGISTRAR' o 'SUBSTITUTE', o un `ADMIN`) asume la titularidad de la sesión pasando su estado de `PLANNED` a `OPEN`.
   - Se fija `owner_id = actor.id`, `ownership_version = 1`, `opened_by = actor.id`, `opened_at = now()` y se incrementa la versión optimista (`version = version + 1`).
2. **Control Estricto de Concurrencia (Regla Normada):**
   - Dos inicios concurrentes **no crean sesiones ni dueños duplicados**.
   - Si un segundo responsable (incluso si cuenta con asignación vigente como docente sustituto) intenta iniciar una sesión que ya fue abierta por otro, la solicitud es rechazada tajantemente con `ConflictError` (`SESSION_ALREADY_OPEN`), retornando en los detalles la identidad del dueño actual (`ownerId`) y la versión de titularidad (`ownershipVersion`).
3. **Idempotencia Segura:**
   - Si el mismo responsable que abrió la sesión reintenta la operación (sea con la misma clave `Idempotency-Key` o invocando el servicio), la operación responde exitosamente retornando la sesión `OPEN` sin alterar la titularidad ni incrementar espuriamente la versión de propiedad.
4. **Validación de Matrícula y No Apertura de Lista Vacía (Regla Normada):**
   - "Si no existe padrón válido, bloquear inicio con explicación administrativa; no abrir una lista vacía por defecto."
   - Si una sección no tiene alumnos matriculados activos, el inicio es bloqueado arrojando `ConflictError`.
   - Si cuenta con alumnos activos, se fija y garantiza el snapshot inmutable en `app.class_roster` considerando las exenciones médicas/deportivas aprobadas en `app.exemptions`.
5. **Respeto al Calendario Escolar y Suspensiones:**
   - Si la fecha lectiva está marcada como no lectiva en `app.calendar_days` (feriado, receso, fin de semana), el inicio es rechazado con `ConflictError`.
6. **Bloqueo de Sesiones Cerradas y Control de Versión Optimista:**
   - Una sesión en estado `CLOSED` rechaza cualquier intento de inicio con `ConflictError`.
   - Un intento de inicio con `expectedVersion` desfasada es rechazado con `ConflictError`.
7. **Seguridad y Permisos Multitenant (`CLASS_START_SCOPE`):**
   - Docentes ajenos a la sección o roles no autorizados (como apoderados `GUARDIAN`) son rechazados con `ForbiddenError`.
8. **Auditoría Append-Only:**
   - Cada inicio exitoso registra un evento inmutable en `app.audit_events` con acción `CLASS_SESSION_STARTED` y detalles de sección, titular y horario.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/classroom-cla-02.test.ts`
- **Casos Probados:**
  - `TC-CLA-02-P`:
    - Docente asignado como tutor inicia sesión planificada obteniendo estado `OPEN`, `ownershipVersion = 1`, `openedAt` válido y persistencia en base de datos.
    - Reintento por el mismo docente responde de forma idempotente conservando la sesión abierta.
    - Administrador (`ADMIN`) puede iniciar la sesión de aula directamente.
  - `TC-CLA-02-N`:
    - REGLA CRÍTICA NORMADA: Dos inicios concurrentes no crean dueños duplicados; rechaza al segundo responsable con `ConflictError`.
    - Docente ajeno a la sección es rechazado con `ForbiddenError`.
    - Apoderado (`GUARDIAN`) es rechazado con `ForbiddenError`.
    - Rechazo con `ConflictError` ante desfasaje de `expectedVersion`.
    - Rechazo con `ConflictError` si la sesión ya se encuentra en estado `CLOSED`.
    - REGLA CRÍTICA NORMADA: Bloqueo de inicio con `ConflictError` si no existe padrón de estudiantes matriculados activos.
    - Bloqueo de inicio con `ConflictError` si la fecha está marcada como no lectiva en `app.calendar_days`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 270
- **Pruebas nuevas:** 10
- **Total acumulado:** 280
- **Archivos de pruebas pasando:** 33 / 33 (100 %)

---

## 5. Artefactos Modificados / Creados
- `src/server/contracts/dtos/classroom.ts` (Esquema Zod y tipo `SessionStartInput`)
- `src/server/classroom/classroom_service.ts` (Implementación de `startClassSession`)
- `tests/integration/classroom-cla-02.test.ts` (Suite completa de integración de T-CLA-02)
- `control/evidencias/T-CLA-02.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-asistencia-aula-v3.md` (2/12 tareas completadas)
