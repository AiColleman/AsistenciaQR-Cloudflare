# Evidencia de Implementación — T-GAT-03: Preview de ingreso

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-03`
- **Requisito Funcional:** `RF-GAT-03`
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Resolución de QR y Ficha Mínima Temporal Congelada (`previewQr`):**
   - El escaneo de un código QR resuelve el token opaco de 256 bits y genera una ficha temporal (`app.scan_previews`) con un TTL exacto de 30 segundos (`expires_at = observed_at + 30s`).
   - La ficha contiene los datos mínimos de identificación del estudiante (código, nombres, grado y sección) y su fotografía oficial protegida mediante enlace firmado temporal de corta duración.
   - **El escaneo por sí solo NO registra la entrada en `gate_entries`:** La persistencia de ingreso es potestad de la confirmación posterior.
2. **Evaluación de Puntualidad en Servidor:**
   - Se evalúa la puntualidad sugerida contrastando la hora de observación del servidor con el horario versionado del turno (`schedules.late_from`), aplicando la regla exclusiva `observed_at < late_from` -> `ON_TIME`, caso contrario `LATE`.
3. **Protección Estricta contra Solapamiento (TC-GAT-03-N):**
   - Mientras una ficha de vista previa se encuentra pendiente en pantalla dentro de su ventana de 30s, ninguna otra lectura o escaneo accidental puede sobrescribirla (`ConflictError` con código `PENDING_SCAN_PREVIEW`).
4. **Liberación y Cancelación Voluntaria (`cancelPreview`):**
   - El operador puede cancelar explícitamente una ficha pendiente mediante `cancelPreview`, pasando el estado a `CANCELLED` y liberando de inmediato el contexto para nuevos escaneos.
5. **Manejo Seguro de Expiración:**
   - Transcurrida la ventana de 30 segundos sin confirmación ni cancelación, el sistema transiciona la ficha a `EXPIRED` y permite realizar un nuevo escaneo sin bloquear al operador.
6. **Validaciones de Seguridad, Revocación y Turno Escolar:**
   - Tokens desconocidos o no registrados se rechazan con `NotFoundError`.
   - Credenciales QR revocadas se rechazan con `ConflictError` (`QR_REVOKED`).
   - Alumnos matriculados en turnos ajenos a la jornada activa de puerta se rechazan con `ConflictError` (`WRONG_SHIFT`).
   - Contextos inactivos o pertenecientes a otros operadores se rechazan con `ForbiddenError` o `ValidationError`.
   - Jornadas de puerta cerradas (`CLOSED`) rechazan nuevos previews con `ConflictError` (`SESSION_CLOSED`).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-03.test.ts`
- **Casos Probados:**
  - `TC-GAT-03-P`:
    - Resolver QR válido y congelar ficha mínima temporal con foto y TTL 30s sin registrar ingreso ordinario en BD.
    - Sugerir puntualidad `ON_TIME` cuando `observed_at < late_from` y `LATE` cuando es posterior.
    - Permitir cancelar ficha pendiente con `cancelPreview` dejando libre el contexto para nuevas lecturas.
    - Permitir nuevo escaneo si la ficha previa expiró (TTL > 30s) sin bloquear al operador.
  - `TC-GAT-03-N`:
    - Rechazar segundo carnet mientras exista una ficha pendiente activa en el mismo contexto (`PENDING_SCAN_PREVIEW`).
    - Rechazar token QR desconocido o inexistente (`NotFoundError`).
    - Rechazar carnet escolar revocado (`QR_REVOKED`).
    - Rechazar estudiante matriculado en turno tarde cuando se escanea en jornada de turno mañana (`WRONG_SHIFT`).
    - Rechazar intento de escaneo en contexto perteneciente a otro operador (`ForbiddenError`).
    - Rechazar intento de escaneo si la jornada de puerta se encuentra cerrada (`SESSION_CLOSED`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 218
- **Pruebas nuevas:** 10
- **Total acumulado:** 228
- **Archivos de pruebas pasando:** 27 / 27 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/023_scan_previews_schema.sql` (Migración de tabla `scan_previews` e índices)
- `db/migrations/023_scan_previews_schema.down.sql` (Script de rollback de migración 023)
- `src/server/contracts/dtos/gate.ts` (DTOs `QrPreviewInputSchema`, `ManualPreviewInputSchema`, `StudentMini`, `ScanPreview`)
- `src/server/gate/gate_service.ts` (Implementación de `previewQr`, `cancelPreview` y `getScanPreview`)
- `tests/integration/gate-gat-03.test.ts` (Suite completa de pruebas de integración con PostgreSQL real)
- `control/evidencias/T-GAT-03.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-03 completada, 3/7)
