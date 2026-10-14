# Evidencia de Implementación — T-CLA-06: Registro manual de aula

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-06`
- **Requisito Funcional:** `RF-CLA-06` (docs/06, docs/09, docs/12 y docs/13)
- **Bloque:** 07 — Control de Asistencia en Aula
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Identificación y Registro Manual Restringido al Padrón Snapshot (TC-CLA-06-P):**
   - El docente puede registrar asistencia sin carnet físico únicamente para estudiantes pertenecientes al padrón esperado (`app.class_roster`) fijado al iniciar la sesión.
   - La operación `previewManual` genera una ficha temporal (`ScanPreview`) con `method = 'MANUAL'` y TTL estricto de 30 segundos.
   - La confirmación (`confirmClass` o `registerManualClassPresence`) persiste el registro en `app.class_results` con `method = 'MANUAL'`, guardando el `actor_id` y el motivo verificado en `observation`.
   - **No altera pertenencia del alumno:** El registro manual no modifica la matrícula ni la asignación del estudiante a su sección anual.
2. **Operación Combinada `registerManualClassPresence`:**
   - Provee una operación unificada que ejecuta la vista previa manual y la confirmación atómica transaccional en un solo flujo, emitiendo evento outbox y auditoría append-only.
3. **Soporte de Idempotencia Total (`Idempotency-Key`):**
   - Integración con `OperationService` (`registerManualClassPresence`): un reintento con la misma clave idempotente devuelve inmediatamente el registro previamente comprometido sin crear registros duplicados ni arrojar `ALREADY_REGISTERED`.
4. **Independencia Absoluta de Puerta y Aula (Regla Normada No Negociable):**
   - El estudiante no requiere ningún ingreso previo de puerta (`app.gate_entries` permanece en 0).
   - Registrar asistencia manual en aula no exige, altera ni inserta registros en puerta.
5. **Rechazo Obligatorio de Estudiantes Fuera de Padrón (TC-CLA-06-N):**
   - Un estudiante de otra sección o un nombre libre no enrolado en la nómina snapshot es rechazado con `ConflictError` (`WRONG_SECTION`).
   - Nombre libre fuera de padrón NUNCA crea alumno ni asistencia.
6. **Verificación Fehaciente de Identidad y Motivo Obligatorio (TC-CLA-06-N):**
   - Requiere explícitamente `identityVerified: true`; de lo contrario es rechazado con `ValidationError`.
   - El motivo (`reason`) debe tener entre 5 y 500 caracteres; cadenas vacías o menores a 5 caracteres son rechazadas con `ValidationError`.
7. **Control Estricto de Titularidad y Estado de Sesión:**
   - Si la sesión se encuentra en estado `CLOSED`, se rechaza con `ConflictError` (`SESSION_CLOSED`).
   - Un docente que no es el propietario actual de la sesión abierta es rechazado con `ForbiddenError`.
   - Un segundo registro manual para un alumno ya asistido es rechazado con `ConflictError` (`ALREADY_REGISTERED`).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite Enfocada del Módulo:** `tests/integration/classroom-cla-06.test.ts`
- **Resultados:** 11/11 tests pasando al 100% GREEN (ejecución rápida enfocada: ~9.8s).
- **Regresión Cruzada:** `tests/integration/classroom-cla-05.test.ts` (10/10 tests pasando al 100% GREEN).

---

## 4. Archivos Modificados / Creados
- `src/server/classroom/classroom_service.ts`:
  - Implementación de `previewManual` con validación contra el roster snapshot inmutable y motivo obligatorio.
  - Implementación de `registerManualClassPresence` con soporte de idempotencia y outbox.
  - Preservación de `manual_reason` en la observación de `class_results`.
- `tests/integration/classroom-cla-06.test.ts`: 11 pruebas de integración para TC-CLA-06-P y TC-CLA-06-N.
- `odd/tasks/control-asistencia-aula-v3.md`: T-CLA-06 marcado como `DONE`.
- `control/estado_implementacion.md`: Trazabilidad actualizada a `DONE`.
- `control/evidencias/T-CLA-06.md`: Este documento de evidencia.

---

## 5. Próxima Tarea Elegible
- **`T-CLA-07`**: Rectificación antes de cierre (`RF-CLA-07` — retiro o corrección de registro erróneo mientras la sesión permanece OPEN, volviendo a PENDING con auditoría append-only sin borrar eventos previos).
