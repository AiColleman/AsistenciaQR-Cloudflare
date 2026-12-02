# Evidencia — T-UX-12-I (Integración Control de puerta unificado · ST-12 + DEC-20)

- **Fecha:** 2026-11-24
- **Tarea:** `T-UX-12-I` (consolida `ST-12` + `ST-13` + `ST-14` según `DEC-20` / `docs/adr/ADR-17.md`)
- **Estado:** `DONE` (cierre directo tras aprobación de `T-UX-12-D` «ya implementalo», pruebas enfocadas de backend + `typecheck` + verificación independiente de seguridad `PASS`, conforme a la regla permanente del propietario del 2026-11-24 en `design/frontend-decisions.md` #9 y `AGENTS.md` paso 6).

## Comportamiento entregado

1. **Interruptores institucionales independientes Puerta / Aula (`DEC-20` / `ADR-17`):**
   - Migración versionada [049_attendance_channel_toggles.sql](../../db/migrations/049_attendance_channel_toggles.sql) y reversión [049_attendance_channel_toggles.down.sql](../../db/migrations/049_attendance_channel_toggles.down.sql): agrega `gate_enabled` y `class_enabled` (`DEFAULT TRUE`) más restricción `CHECK (gate_enabled OR class_enabled)` sobre `app.schools`. Ensayada reversión (`down`) y reaplicación (`up`) sobre PostgreSQL real.
   - `WorkspaceService` (`src/server/workspace/workspace_service.ts`) y `WorkspaceViewSchema` (`src/server/contracts/dtos/workspace.ts`) exponen `gateEnabled` y `classEnabled` en `GET /api/v1/workspace`; `public/workspace/workspace.js` oculta limpiamente los módulos desactivados en navegación para roles no-`ADMIN` sin afectar datos históricos ni impedir su reactivación por `ADMIN`.
   - `GateService.updateAttendanceChannels` (`ADMIN` vigente, `FOR UPDATE`, `expectedVersion`, cierre automático de contextos/previews activos de puerta al desactivar Puerta y evento auditable `ATTENDANCE_CHANNELS_UPDATED`).

2. **Endurecimiento de dominio y frontera HTTP `/api/v1/gate/*`:**
   - `src/server/gate/gate_service.ts`:
     - `resolveGateScope` + `assertScopeAllows`: cuenta `active = TRUE` y `scope_grants` acotados a `schoolId` (`SCHOOL`, `SHIFT`/`GATE_SHIFT`, `GATE_POINT`), revalidados en `createScanContext`, `getGateDay`, `getGateExpectedWithStatus`, `closeGateDay`, `listGateEntries`, `getGateEntry`, `previewQr`, `previewManual`, `confirmGate` y `getGateConsoleState`.
     - Serialización TOCTOU (`assertGateChannelEnabled` con `FOR SHARE` sobre `app.schools`, `previewQr` y `previewManual` en transacción bloqueando `app.scan_contexts FOR UPDATE OF sc` + detección temprana `ALREADY_REGISTERED`).
     - `confirmGate` atómico con `pg_advisory_xact_lock` e idempotencia dentro de la misma transacción del commit (mapeando `23505` → `IdempotencyMismatchError`).
     - `getActivePreviewPrivatePhoto`: entrega bytes saneados sin EXIF (`sanitizeAndStripExif`) exclusivamente mientras la vista previa esté `PENDING`, no vencida, del mismo operador y en contexto activo de puerta.
     - `endScanContext` / `endScanContextOwned`: valida titularidad o rol `ADMIN`, idempotente si ya estaba cerrado y expira vistas previas `PENDING`.
   - `src/server/gate/gate_http.ts` + 14 rutas Next.js App Router bajo `src/app/api/v1/gate/`:
     - `context`, `channels`, `days`, `days/[id]/close`, `scan-contexts`, `scan-contexts/[id]/end`, `qr-previews`, `students-search`, `manual-previews`, `previews/[id]/photo`, `previews/[id]/confirm`, `previews/[id]/cancel`, `entries`, `exceptions`.
     - Validación estricta de query (rechazo `422` si llega `token` por URL), CSRF `requireJsonOrigin`, MFA obligatorio si `mfaRequired && !mfaVerified`, `Idempotency-Key` UUID obligatorio en mutaciones, `assertAdminAccess` previo a reserva idempotente en `channels`/`openDay`, `assertGateOperational` en `exceptions`, y cabeceras `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.

3. **Integración en `/workspace` (`ST-12` + `ST-13` + `ST-14` unificadas):**
   - `public/workspace/gate.js` (`SchoolGate`), `public/workspace/gate.css`, `public/workspace/index.html` y `public/workspace/workspace.js` (montaje para `ADMIN` en `Asistencia`/`Puerta` y `CONTROL_STAFF` en `Puerta`).
   - Cámara óptica local (`getUserMedia` + `BarcodeDetector`) más entrada enmascarada para lector USB 2D (`type="password"`, limpieza inmediata sin exponer token), bloqueo antisustitución de 30 s con fotografía privada verificada, búsqueda manual «Sin carnet», pestaña «Ingresos del día y excepciones» (`NO_ENTRY` al cierre sin afectar aula), timeout de red de 15 s, clave idempotente estable en reintentos de confirmación, guardas `busy` y limpieza total en `dispose()`.

## Verificaciones ejecutadas

- **Migración ensayada (down + up):**
  - `npx tsx db/cli.ts down 049_attendance_channel_toggles` → `PASS`
  - `npm run db:migrate` → `049_attendance_channel_toggles` aplicada → `PASS`
- **Pruebas nuevas (backend HTTP):**
  - `tests/unit/gate-http.test.ts` (observado `RED` inicial → `GREEN` final): **6/6 PASS**.
- **Regresiones de backend afectadas (PostgreSQL real):**
  - `tests/integration/gate-gat-01.test.ts` (9), `gate-gat-02.test.ts` (8), `gate-gat-03.test.ts` (10), `gate-gat-04.test.ts` (10), `gate-gat-05.test.ts` (11), `gate-gat-06.test.ts` (7), `gate-gat-07.test.ts` (7): **62/62 PASS** (68/68 junto con `gate-http.test.ts`).
  - `tests/integration/workspace-context.test.ts`: **6/6 PASS**.
- **Tipos y sintaxis:**
  - `npm run typecheck` (`tsc --noEmit`): **PASS**.
  - `node --check public/workspace/gate.js` y `node --check public/workspace/workspace.js`: **PASS**.
- **Pruebas de frontend / navegador / teclado manual:** no ejecutadas por instrucción explícita y permanente del propietario.
- **Verificación independiente de seguridad (`verify` role, subagente `a388a268-3cfc-460b-a1a3-bc578cdec91e`):**
  - Pasada 1: detectó 4 hallazgos `ALTA`, 2 `MEDIA` y 2 `BAJA`; todos remediados y revalidados.
  - Pasada 2: **PASS** en `S1`, `S2` y `S3` con **0 hallazgos abiertos**.

## Riesgos y próximo paso

- **Riesgo residual:** `Risk: items 1, 2, 4` (migración `049`, autorización/fotos/MFA y concurrencia de escaneo/idempotencia), mitigados mediante transacciones con bloqueos ordenados y verificación independiente `PASS`. Nota no bloqueante: al refrescar sesión, `schoolChannels` en memoria de cliente conserva overrides locales hasta recargar pestaña.
- **Evaluación visual y UX integral:** diferida al cierre de las 6 pantallas `DEC-20` mediante simulación con dataset sintético realista.
- **Próximo ID elegible (Pantalla 2 de 6 `DEC-20`):** `T-UX-15-D` — Diseñar y aprobar **Aula unificada (`ST-15` + `ST-16` + `ST-17` + `ST-18` + `ST-19`, descartando `ST-20` y `ST-22`)**.

## Revisión del rol Control de puerta · 2026-12-01

- **Aprobación y estado**. El propietario autorizó la integración con «integralo al sistema». E4 (S5) en `DONE`. [Prototipo de Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=257-392).
- **Aplicación**. `/workspace` muestra una entrada lateral para el operador. El carné y lector 2D de Figma se exportaron como PNG local de 248 × 149. La búsqueda y la lectura conducen a una ficha privada y una confirmación explícita. El check aparece al recibir la confirmación del servidor. Los cinco ingresos confirmados siguen visibles durante la siguiente lectura.
- **Consultas y permisos**. Los registros y el avance por grado y sección se consultan en diálogos centrados. El operador consulta el resumen del cierre automático y puede registrar una llegada posterior según su alcance. Dirección puede ejecutar un cierre manual. El acceso a Aula sigue disponible únicamente cuando existe permiso vigente.
- **Regresión focalizada**. `npm.cmd test -- tests/unit/gate-http.test.ts` pasó 7/7. La revisión reutiliza el contrato de puerta, por lo que no requirió pruebas nuevas. El tipado del árbol propuesto fue reejecutado tras ajustar la cámara y la fecha. `npm.cmd run typecheck` y el tipado del candidato aislado sobre `ca9e42e` pasaron.
- **Verificación independiente**. PASS de fuente para S1, S2 y S5. Se comprobó el alcance por colegio y turno, la protección de la foto, el escaneo por POST, la confirmación y la continuidad al cerrar. La revisión visual y del lector físico corresponde a la simulación integral.
- `Risk: items 2, 4` por acceso a la identidad y concurrencia de escaneo. El siguiente punto es E5, revisión de Aula docente (`ST-15`).

### Cámara al confirmar el ingreso

- El propietario pidió que la cámara vuelva a quedar lista al validar, sin pulsar F2. Al guardar el ingreso, Control de puerta reanuda la lectura o abre la cámara si el mismo turno continúa abierto. El campo de escaneo recupera el foco.
- La lectura omite las detecciones consecutivas del carné anterior. Cuando el navegador deniega el permiso o falta la cámara, el lector óptico y la búsqueda siguen disponibles.
- Regresión HTTP 7/7 PASS. Pasaron el tipado del árbol actual y del candidato aislado y la verificación independiente de fuente. Validación con cámara física pendiente de la simulación integral. `Risk: items 2, 4` por permiso de cámara y concurrencia de lecturas.
