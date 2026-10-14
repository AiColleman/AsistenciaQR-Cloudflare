# Evidencia de Implementación — T-CLA-03: Preview QR en aula

## 1. Identificación y Requisitos
- **Tarea:** `T-CLA-03`
- **Requisito Funcional:** `RF-CLA-03` (y soporte a RF-GAT-02, RF-GAT-03, docs/06, docs/12 y docs/13)
- **Bloque:** 07 — Control de Asistencia en Aula
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Independencia Absoluta de Puerta y Aula (Regla Normada No Negociable, TC-CLA-03-P):**
   - No se exige ni fabrica el registro de puerta.
   - Un estudiante sin ningún registro en puerta (`app.gate_entries` vacío) obtiene un preview QR de aula completamente válido, con ficha temporal congelada de 30s.
2. **Apertura de Contexto de Escaneo Autenticado (`createScanContext`):**
   - Contexto de tipo `'CLASS'` asociado a la sesión de aula abierta (`class_session_id`).
   - Cierra automáticamente cualquier contexto previo activo del mismo operador para evitar fugas de contexto.
   - Valida que la sesión esté en estado `OPEN`; rechaza sesiones en `PLANNED` o `CLOSED` con `ConflictError`.
3. **Control Estricto de Titularidad y Rechazo de Docente Ajeno (TC-CLA-03-N):**
   - Solo el docente propietario vigente (`owner_id`) de la sesión de aula (o un `ADMIN`) puede abrir un contexto de escaneo y generar previews.
   - Un docente ajeno es rechazado tajantemente con `ForbiddenError`.
   - Si un operador ajeno intenta usar el `scanContextId` de otro docente, es rechazado con `ForbiddenError`.
4. **Ficha Temporal Congelada con TTL Estricto de 30 Segundos (`previewQr`):**
   - `observedAt` y `expiresAt` con exactamente 30 segundos de diferencia (`TTL 30s`).
   - Muestra la foto firmada del estudiante (si existe), nombres y apellidos, código y etiqueta de grado y sección (`StudentMini`).
   - Persistida en `app.scan_previews` en estado `PENDING` con `ownership_version` sincronizado a la sesión.
5. **Validación de Carnet QR Vigente:**
   - Hashing seguro SHA-256 del token para lookup contra `app.student_qr_credentials`.
   - Rechazo de credenciales con estado `REVOKED` arrojando `ConflictError` (`QR_REVOKED`).
   - Rechazo de tokens desconocidos o alterados arrojando `NotFoundError`.
6. **Validación Estricta de Padrón y Rechazo de Estudiante de Otra Sección (TC-CLA-03-N):**
   - Verifica pertenencia contra el snapshot de nómina inmutable en `app.class_roster` de la sesión.
   - Si un alumno de otra sección presenta su QR, es rechazado arrojando `ConflictError` (`WRONG_SECTION`).
7. **Puntualidad ROLL_CALL No Deduce Tardanza por Hora de Escaneo (Regla Normada):**
   - En modalidad `ROLL_CALL`, la puntualidad sugerida en el preview es estrictamente `UNDETERMINED` (no clasifica tardanza por hora de escaneo en lista).
   - En modalidad `AT_ARRIVAL`, evalúa el umbral horario `late_from` del horario de aula activo.
8. **Cancelación Segura e Idempotente (`cancelPreview`):**
   - Permite al docente titular cancelar una ficha de preview activa (`PENDING` -> `CANCELLED`), liberando el contexto para una nueva lectura.
   - Reintentos sobre una ficha cancelada responden con `status: 'OK'` de manera idempotente.
9. **Manejo de Concurrencia y Expiración Automática:**
   - Rechaza escaneos simultáneos si ya existe un preview en estado `PENDING` no caducado en ese contexto (`ConflictError`: `PENDING_SCAN_PREVIEW`).
   - Al cumplirse los 30 segundos de TTL, el preview pasa automáticamente a `EXPIRED` en la siguiente lectura, habilitando un nuevo escaneo sin bloquear al docente.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/classroom-cla-03.test.ts`
- **Casos Probados:**
  - `TC-CLA-03-P`:
    - Docente titular abre contexto de escaneo y genera preview QR válido con TTL de 30s sin registro en puerta (`gate_entries` vacío).
    - Cancelación de preview activo en base de datos e idempotencia en reintentos.
  - `TC-CLA-03-N`:
    - Rechazo de alumno de otra sección escolar con `ConflictError` (`WRONG_SECTION`).
    - Rechazo con `ForbiddenError` si docente ajeno intenta abrir contexto en sesión ajena.
    - Rechazo con `ForbiddenError` si un operador ajeno intenta usar el contexto de escaneo de otro docente.
    - Rechazo de credenciales QR revocadas (`ConflictError`: `QR_REVOKED`) o desconocidas (`NotFoundError`).
    - Rechazo de escaneo concurrente si ya existe un preview `PENDING` vigente en el contexto.
    - Expiración automática tras 30 segundos (TTL) permitiendo nuevo escaneo y marcando el anterior como `EXPIRED`.
    - Rechazo de apertura de contexto de escaneo si la sesión de aula no está en estado `OPEN`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 280
- **Pruebas nuevas:** 9
- **Total acumulado:** 289
- **Archivos de pruebas pasando:** 34 / 34 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/028_class_scan_contexts_fkey.sql` (Migración DDL para FK e índices de contexto de aula)
- `db/migrations/028_class_scan_contexts_fkey.down.sql` (Rollback de migración 028)
- `src/server/contracts/dtos/classroom.ts` (DTOs `CreateClassScanContextInput`, `CreateClassScanContextInputSchema`, `ScanContextView`)
- `src/server/classroom/classroom_service.ts` (Implementación de `createScanContext`, `previewQr`, `cancelPreview`)
- `tests/integration/classroom-cla-03.test.ts` (Suite completa de integración de T-CLA-03)
- `control/evidencias/T-CLA-03.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-asistencia-aula-v3.md` (3/12 tareas completadas)
