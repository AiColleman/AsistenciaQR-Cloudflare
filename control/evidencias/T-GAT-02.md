# Evidencia de Implementación — T-GAT-02: Contexto de escaneo general

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-02`
- **Requisito Funcional:** `RF-GAT-02`
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Apertura y Cierre de Contexto Autenticado (`createScanContext`, `endScanContext`):**
   - El operador de control (`CONTROL_STAFF` o `ADMIN`) inicia sesión de escaneo vinculando su actor autenticado, la jornada de puerta activa y el punto de ingreso físico seleccionado.
   - La información contextual (nombre del punto de ingreso, turno, fecha escolar y horario) queda visible y asociada a cada escaneo.
2. **Prohibición Estricta de Modo Anónimo y Control de Permiso de Cámara (RF-GAT-02):**
   - Si el permiso de cámara no está explícitamente concedido (`cameraGranted === false`), el sistema rechaza la apertura del contexto de inmediato con `ValidationError`.
   - Se impide completamente cualquier operación en modo anónimo o sin verificación de cámara activa.
3. **Cierre Atómico de Contextos Previos por Operador:**
   - Un operador solo puede tener un contexto de escaneo activo simultáneamente.
   - Si abre un nuevo contexto, el sistema desactiva y finaliza atómicamente en la misma transacción cualquier contexto activo previo del mismo operador (`active = false`, `ended_at = now`).
4. **Protección contra Jornadas Cerradas y Puntos Inactivos:**
   - No se permite abrir contexto de escaneo si la jornada de puerta está `CLOSED` o `CANCELLED` (`ConflictError`).
   - No se permite asociar un punto de ingreso inactivo (`ValidationError`).
5. **Seguridad, Roles y Aislamiento Multitenant:**
   - Usuarios con roles no autorizados (ej. `TEACHER` sin concesión explícita) son rechazados con `ForbiddenError`.
   - Jornadas o puntos de ingreso pertenecientes a otra institución escolar son rechazados con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-02.test.ts`
- **Casos Probados:**
  - `TC-GAT-02-P`:
    - Operador de control (`CONTROL_STAFF`) abre contexto de escaneo con cámara autorizada y visualiza punto y turno claramente.
    - Cierre ordenado y voluntario del contexto de escaneo al culminar la guardia (`ended_at`, `active = false`).
    - Apertura de nuevo contexto cierra automáticamente cualquier contexto previo del operador.
  - `TC-GAT-02-N`:
    - Rechazo de apertura si `cameraGranted` es `false` impidiendo modo anónimo (`ValidationError`).
    - Rechazo a usuarios sin rol autorizado con `ForbiddenError`.
    - Rechazo de apertura si la jornada está cerrada (`ConflictError`).
    - Rechazo de apertura con punto de ingreso inactivo (`ValidationError`).
    - Rechazo de apertura con jornada o punto de otra institución con `NotFoundError`.

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 210
- **Pruebas nuevas:** 8
- **Total acumulado:** 218
- **Archivos de pruebas pasando:** 26 / 26 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/022_scan_contexts_schema.sql` (Migración con tabla `scan_contexts`)
- `db/migrations/022_scan_contexts_schema.down.sql` (Script de rollback de migración 022)
- `src/server/gate/gate_service.ts` (Implementación de métodos de contexto de escaneo y validación de permisos)
- `tests/integration/gate-gat-02.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/evidencias/T-GAT-02.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-02 completada, 2/7)
