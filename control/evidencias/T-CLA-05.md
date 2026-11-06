# Evidencia de Implementación — T-CLA-05: Puntualidad por procedimiento en aula

> **Actualización 2026-11-05:** el propietario decidió que en aula no existe tardanza. Esta evidencia de 2026-10-14 describe el comportamiento anterior y se conserva como historial; el ajuste vigente se documenta al final.

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-05`
- **Requisito Funcional:** `RF-CLA-05` (docs/06, docs/07, docs/12 y docs/13)
- **Bloque:** 07 — Control de Asistencia en Aula
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Puntualidad en Modalidad ROLL_CALL (TC-CLA-05-P):**
   - El docente pasa lista con los alumnos ya dentro del aula.
   - Si el docente declara puntualidad `ON_TIME`, el registro se asienta con `punctuality = 'ON_TIME'` y `time_source = 'DECLARED'`, aun cuando el escaneo o confirmación se realice con posterioridad al umbral horario (`late_from`) de la sección (por ejemplo, a las 09:30 AM con umbral de 08:15 AM).
   - NUNCA se clasifica como tardanza únicamente por la hora del escaneo o reloj del servidor.
2. **Puntualidad en Modalidad AT_ARRIVAL (TC-CLA-05-P):**
   - El estudiante es escaneado al ingresar al aula.
   - Si no hay declaración manual, la puntualidad se evalúa automáticamente contra el umbral `late_from` del horario aplicable:
     - Escaneo antes de `late_from` (ej. 08:05 AM < 08:15 AM) -> `punctuality = 'ON_TIME'`, `time_source = 'SERVER_OBSERVED'`.
     - Escaneo después de `late_from` (ej. 08:25 AM > 08:15 AM) -> `punctuality = 'LATE'`, `time_source = 'SERVER_OBSERVED'`.
3. **Declaración y Rectificación Posterior de Puntualidad (`declarePunctuality`):**
   - El docente responsable de la sesión abierta o un `ADMIN` pueden declarar o actualizar la puntualidad de un registro (`ON_TIME`, `LATE`, `UNDETERMINED`) mientras la sesión permanezca en estado `OPEN`.
   - Se actualiza `time_source = 'DECLARED'`, se incrementa la versión del registro y se registra opcionalmente la hora efectiva de llegada (`declaredArrivalAt`).
   - Genera auditoría inmutable en `app.audit_events` con acción `'CLASSROOM_PUNCTUALITY_DECLARED'`, registrando valores anterior y nuevo.
4. **Sin Observación Suficiente Queda Estrictamente UNDETERMINED (TC-CLA-05-N):**
   - En modalidad `ROLL_CALL`, si se confirma la presencia sin declaración explícita de puntualidad, el resultado queda estrictamente con `punctuality = 'UNDETERMINED'` y `time_source = 'SERVER_OBSERVED'`.
   - El sistema no inventa tardanzas ni asistencias puntuales automáticas por la hora de lectura.
5. **Obligatoriedad de Motivo/Observación al Declarar LATE (TC-CLA-05-N):**
   - Conforme a docs/06, un `LATE` declarado exige motivo u observación.
   - Tanto en `confirmClass` como en `declarePunctuality`, registrar `LATE` sin observación o con espacios en blanco es rechazado con `ValidationError`.
6. **Inmutabilidad Posterior al Cierre (TC-CLA-05-N):**
   - Si la sesión se encuentra en estado `CLOSED`, cualquier intento de rectificación de puntualidad mediante `declarePunctuality` es rechazado con `ConflictError`.
7. **Control Estricto de Titularidad y Autorización:**
   - Un docente ajeno a la institución o no asignado a la titularidad de la sesión es rechazado con `ForbiddenError`.
   - Un resultado inexistente es rechazado con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite Enfocada del Módulo:** `tests/integration/classroom-cla-05.test.ts`
- **Resultados:** 10/10 tests pasando al 100% GREEN (ejecución rápida enfocada: ~7.5s).
- **Regresión Cruzada:** `tests/integration/classroom-cla-04.test.ts` (9/9 tests pasando al 100% GREEN).

---

## 4. Archivos Modificados / Creados
- `src/server/contracts/dtos/classroom.ts`: DTOs `DeclarePunctualityInputSchema` y `DeclarePunctualityInput`.
- `src/server/classroom/classroom_service.ts`:
  - Implementación de `declarePunctuality`.
  - Validación obligatoria de motivo para `LATE` declarado en `confirmClass` y `declarePunctuality`.
  - Soporte de resolución jerárquica de horario (`SECTION > SHIFT`) en `listClassSessions` y `startClassSession`.
- `tests/integration/classroom-cla-05.test.ts`: 10 pruebas de integración para TC-CLA-05-P y TC-CLA-05-N.
- `odd/tasks/control-asistencia-aula-v3.md`: T-CLA-05 marcado como `DONE`.
- `control/evidencias/T-CLA-05.md`: Este documento de evidencia.

---

## 5. Próxima Tarea Elegible
- **`T-CLA-06`**: Registro manual de aula (`RF-CLA-06` — registro sin carnet restringido al padrón de la sección, con verificación de identidad y motivo obligatorio).

## 6. Adaptación: presencia sin puntualidad de aula — 2026-11-05

El registro ordinario por QR y el manual dejan de calcular o aceptar puntualidad y hora de llegada declarada en aula, incluso cuando la sesión conserva un horario histórico. El esquema heredado usa `UNDETERMINED` como valor interno de compatibilidad, sin calcular tardanza; la hora de lectura no se presenta como hora de llegada. Las solicitudes históricas idempotentes conservan su respuesta previa, y los resultados ya guardados no se reclasifican. Puerta mantiene su propio contrato y comportamiento.

En PostgreSQL 18.6 temporal aislado y con datos ficticios: `classroom-cla-05.test.ts` pasó 12/12. La comprobación nueva falló inicialmente al detectar tardanza en horario histórico y aceptación de declaración; tras el cambio pasó. La revisión independiente detectó una regresión de recuperación idempotente histórica; se agregaron dos casos que fallaron antes de la corrección y pasaron después, incluyendo hash distinto y operación pendiente. El verificador confirmó la corrección mediante revisión limitada.

Regresiones enfocadas posteriores a la corrección: `classroom-cla-04.test.ts`, 2/2 casos seleccionados; `classroom-cla-06.test.ts`, 2/2 casos seleccionados. Se repitieron por el cambio en validación compartida. No se ejecutaron pruebas de maqueta ni suite global. El cierre, las correcciones y las consultas de aula siguen pendientes de adaptación; esta evidencia no acredita que todo el sistema esté libre de faltas o tardanzas de aula.
