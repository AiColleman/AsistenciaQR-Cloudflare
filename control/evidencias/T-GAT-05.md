# Evidencia de Implementación — T-GAT-05: Ingreso manual controlado

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-05`
- **Requisito Funcional:** `RF-GAT-05`
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Búsqueda Dentro del Ámbito del Turno Lectivo (`searchExpectedStudents`):**
   - El operador consulta alumnos dentro del padrón esperado inmutable fijado en la jornada de puerta (`app.gate_expected`), asegurando que solo se listen alumnos del turno correspondiente.
   - Permite búsqueda por coincidencia insensible a mayúsculas/minúsculas en código de estudiante, nombres, apellidos o número de documento.
   - Retorna la ficha con indicador `hasEntry: boolean` para advertir si el alumno ya cuenta con un ingreso confirmado en la jornada.
2. **Generación de Preview Manual con Identidad Verificada (`previewManual`):**
   - Operación autorizada para operadores autenticados en su contexto activo de escaneo (`SCAN_OWNER`).
   - Requiere obligatoriamente verificación afirmativa de identidad (`identityVerified: true`). Si la identidad es dudosa o no verificada (`identityVerified !== true`), la solicitud es rechazada de inmediato ("Identidad dudosa sin autorización adicional no se confirma ordinariamente").
   - Requiere motivo obligatorio no trivial (`reason` con longitud entre 5 y 500 caracteres, ej. "Estudiante olvidó su carnet escolar en casa").
   - Congela una ficha temporal mínima (`ScanPreview`) con foto privada firmada con token HMAC de 60s, TTL estricto de 30 segundos y sugerencia de puntualidad (`ON_TIME` o `LATE`) según el horario versionado del turno.
   - Se persiste en `app.scan_previews` con `method = 'MANUAL'`, `credential_id = NULL` y `manual_reason`.
3. **Confirmación Transaccional y Auditoría del Responsable:**
   - La confirmación mediante `confirmGate(previewId)` persiste el ingreso en `app.gate_entries` registrando `method = 'MANUAL'`, `credential_id = NULL` y `actor_id` correspondiente al operador que realizó la verificación.
   - El preview se marca atómicamente como `CONSUMED`.
   - Se emite el evento de dominio `GateEntryConfirmed.v1` en `app.outbox_events` y se registra auditoría en `app.audit_events`.
4. **Validaciones de Seguridad y Casos Negativos (TC-GAT-05-N):**
   - Rechazo por identidad no verificada (`identityVerified: false`) mediante esquema estricto.
   - Rechazo por motivo insuficiente (< 5 caracteres) o vacío (`ValidationError`).
   - Rechazo de alumnos pertenecientes a otro turno lectivo (`ConflictError: WRONG_SHIFT`).
   - Rechazo si el estudiante ya cuenta con un ingreso confirmado activo en la jornada (`ConflictError: ALREADY_REGISTERED`).
   - Rechazo por solapamiento si ya existe un preview `PENDING` no expirado en el contexto (`ConflictError: PENDING_SCAN_PREVIEW`).
   - Rechazo si el contexto de escaneo fue cerrado (`ValidationError`).
   - Rechazo si la jornada de puerta fue cerrada (`ConflictError: SESSION_CLOSED`).
   - Rechazo si el actor carece de permisos de operador (`ForbiddenError`).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-05.test.ts`
- **Casos Probados:**
  - `TC-GAT-05-P`:
    - Búsqueda de alumnos esperados dentro del ámbito del turno lectivo de la jornada (`searchExpectedStudents`).
    - Creación de preview manual con `identityVerified: true`, foto firmada, TTL 30s y confirmación transaccional con `method = 'MANUAL'` y operador responsable en `app.gate_entries`.
    - Registro de puntualidad sugerida `LATE` y persistencia al confirmar cuando la hora de observación excede `late_from`.
  - `TC-GAT-05-N`:
    - Rechazo de preview manual si `identityVerified` no es `true` (identidad dudosa).
    - Rechazo de preview manual con motivo menor a 5 caracteres o vacío (`ValidationError`).
    - Rechazo de preview manual para estudiante matriculado en otro turno lectivo (`WRONG_SHIFT`).
    - Rechazo de preview manual si el estudiante ya cuenta con ingreso confirmado en la jornada (`ALREADY_REGISTERED`).
    - Rechazo de preview manual por solapamiento con ficha pendiente no expirada (`PENDING_SCAN_PREVIEW`).
    - Rechazo de preview manual si el contexto de escaneo fue finalizado.
    - Rechazo de preview manual si la jornada de puerta fue cerrada (`SESSION_CLOSED`).
    - Rechazo si el actor no tiene permisos de operador de puerta (`ForbiddenError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 238
- **Pruebas nuevas:** 11
- **Total acumulado:** 249
- **Archivos de pruebas pasando:** 29 / 29 (100 %)

---

## 5. Artefactos Modificados / Creados
- `src/server/gate/gate_service.ts` (Implementación de `searchExpectedStudents` y `previewManual`)
- `tests/integration/gate-gat-05.test.ts` (Suite completa de integración con PostgreSQL 18.6 real)
- `control/evidencias/T-GAT-05.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-05 completada, 5/7)
