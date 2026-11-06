# Evidencia de Implementación: T-CLA-08 (RF-CLA-08)

> **Actualización 2026-11-05:** la evidencia original describe el resumen anterior, que anticipaba ausencias. El resumen vigente usa «No registrado»; el cierre todavía requiere adaptación en T-CLA-09.

## Datos de la Tarea
- **ID:** T-CLA-08
- **Requisito:** RF-CLA-08 (Resumen de cierre)
- **Operaciones:** `previewClassClose` (`POST /class/sessions/{id}/close-preview`), `previewClassClosure`
- **Contrato:** DTO `SessionStartInput` (`SessionStart`) -> `ClosePreview` (`{ id, sessionId, sessionVersion, rosterVersion, counts, wouldBeAbsent, expiresAt }`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Migración 033 (`app.close_previews`):**
   - Tabla `app.close_previews` con snapshot inmutable de sesión, versión, conteos consolidados (`counts`), hash criptográfico de IDs de alumnos ausentes (`absent_ids_hash`), creador y caducidad.
   - Restricciones de estado (`PENDING`, `CONSUMED`, `EXPIRED`, `CANCELLED`) y TTL coherente.
2. **Generación del resumen de cierre (`previewClassClose` / `previewClassClosure`):**
   - Requiere sesión en estado `OPEN` (rechaza sesiones cerradas con `ConflictError`, `SESSION_NOT_OPEN`).
   - Control de concurrencia optimista (`session.version === input.expectedVersion`, `ConflictError` con `VERSION_CONFLICT` si no coincide).
   - Autorización por rol/objeto: solo el titular de la sesión o `ADMIN` pueden solicitar el resumen (`ForbiddenError` en caso contrario).
   - Bloqueo por escaneos pendientes: si existe algún preview QR o manual `PENDING` para la sesión, bloquea el cierre con `ConflictError` (`PENDING_SCAN_PREVIEW`).
   - Bloqueo por incidencias operativas activas de aula: si hay una incidencia activa en contexto `CLASS` o `BOTH`, bloquea con `ConflictError` (`REVIEW_REQUIRED`). Incidencias exclusivas de puerta (`GATE`) no bloquean.
   - Cálculo exacto en servidor:
     - `counts.present`: alumnos con asistencia confirmada activa.
     - `counts.absent`: ausencias previas consolidadas (0 antes del cierre).
     - `counts.pending`: alumnos esperados en el padrón sin registro activo que pasarán a ausentes.
     - `counts.exempt`: alumnos con exención oficial en el padrón.
   - Extracción nominativa de futuros ausentes (`wouldBeAbsent: StudentMini[]`) con código, nombre y apellidos y etiqueta de sección, permitiendo al docente revisar la lista antes de la decisión de cierre.
   - Generación de `closePreviewId` con TTL de 60 segundos (`DT: 60s`).
   - Soporte total de `Idempotency-Key` mediante `OperationService`.

## Verificación y Pruebas
- Suite: `tests/integration/classroom-cla-08.test.ts`
- Resultado: **11/11 tests pasando (100% GREEN) en ~6.3s**
- Escenarios cubiertos:
  - `TC-CLA-08-P`:
    - Producción de ClosePreview con conteos exactos, TTL de 60s y lista nominativa de futuros ausentes.
    - Soporte de `Idempotency-Key` con replay exacto y detección de mismatch.
    - Acceso autorizado para administradores sobre sesiones de cualquier docente.
    - Funcionamiento a través del alias `previewClassClosure`.
  - `TC-CLA-08-N`:
    - Bloqueo ante preview QR/manual pendiente (`PENDING_SCAN_PREVIEW`).
    - Bloqueo ante incidencia operativa activa de aula (`REVIEW_REQUIRED`).
    - No bloqueo ante incidencia exclusiva de puerta (`GATE`).
    - Rechazo de sesión cerrada (`SESSION_NOT_OPEN`).
    - Rechazo ante desfasaje de versión optimista (`VERSION_CONFLICT`).
    - Rechazo a docente no titular ni admin (`ForbiddenError`).
    - Rechazo si la sesión no existe (`NotFoundError`).
- Regresión cruzada: `tests/integration/classroom-cla-07.test.ts` (11/11 tests pasando al 100% en ~6.9s).

## Adaptación: resumen de estudiantes sin registro — 2026-11-05

Los resúmenes nuevos devuelven `notRegistered` con los estudiantes sin registro, sin llamarlos futuros ausentes. Se conservan el orden, el conteo de pendientes, la caducidad y el identificador del resumen. Los replays idempotentes históricos mantienen intacta su respuesta anterior; el contrato reconoce ambas formas exclusivamente. Los nombres de columnas históricas de la base no se migraron ni se reclasificaron datos.

En PostgreSQL 18.6 temporal aislado: el caso nuevo falló antes del cambio y `classroom-cla-08.test.ts` pasó 12/12 después. La revisión independiente no identificó bloqueos nuevos en el resumen. **Limitación:** `closeClassSession` todavía aplica la regla anterior y puede generar faltas; la adaptación completa y el uso real requieren T-CLA-09. No se ejecutaron pruebas de maqueta ni suite global.
