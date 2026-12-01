# Evidencia — T-UX-08-I · Integración de Personal del colegio y operación automática por rol activo (ST-08 · DEC-20, DEC-21, DEC-22)

**Estado:** DONE (cierre directo conforme a la regla permanente del propietario del 2026-11-24 tras aprobación de `T-UX-08-D` en `93d5cfd`, pruebas enfocadas de backend en verde, `typecheck` PASS y verificación independiente de seguridad `PASS`; la revisión visual integral y ajustes UX se efectuarán al completar las 6 pantallas `DEC-20` mediante simulación con dataset sintético).

## Comportamiento entregado
1. **Migración aditiva versionada (`050_staff_invitation_names`):**
   - [`db/migrations/050_staff_invitation_names.sql`](../../db/migrations/050_staff_invitation_names.sql) y [`.down.sql`](../../db/migrations/050_staff_invitation_names.down.sql): añade `given_names`, `family_names`, `revoked_at`, `revoked_by` e índice parcial `idx_invitations_school_pending` en `app.invitations`. Ensayada `up` → `down` → `up` en PostgreSQL local.
2. **Backend `DEC-22` (operación diaria automática por rol activo, [`ADR-19`](../../docs/adr/ADR-19.md)):**
   - [`src/server/workspace/workspace_service.ts`](../../src/server/workspace/workspace_service.ts):
     - Cualquier cuenta activa con rol **`CONTROL_STAFF`** vigente recibe automáticamente los contextos `GATE_SHIFT` (`capabilities: ['gate']`) de su colegio sin requerir `scope_grants` manuales (coordinado con `GateService.resolveGateScope` y `gate_http.ts`).
     - Cualquier cuenta activa con rol **`TEACHER`** vigente recibe automáticamente las secciones activas del año escolar abierto (`capabilities: ['classroom']`, `tutor: false`) sin requerir `section_staff_assignments` ni `scope_grants`.
     - Mantiene estricto aislamiento de `GUARDIAN` a sus vínculos activos verificados, reserva `reports` a `ADMIN` y bloquea cuentas suspendidas (`401`), roles vencidos/futuros o falta de MFA (`403`).
3. **Gestión de personal y seguridad en `AuthService` y `/api/v1/staff/*`:**
   - [`src/server/contracts/dtos/auth.ts`](../../src/server/contracts/dtos/auth.ts) y [`src/server/auth/auth_service.ts`](../../src/server/auth/auth_service.ts):
     - `listStaffDirectory`: lista únicamente personal del colegio (`ADMIN`, `TEACHER`, `CONTROL_STAFF`, incluyendo cuentas suspendidas para reactivación, excluyendo cuentas puramente `GUARDIAN` y otros colegios) + invitaciones pendientes vigentes sin exponer nunca `token_hash` ni tokens crudos.
     - `invite` y `acceptInvite`: serialización con `pg_advisory_xact_lock` por correo normalizado, bloqueo de cross-school account takeover y sobrescritura de cuentas existentes/con contraseña/suspendidas/`GUARDIAN`-only (`409`), prevención de invitaciones pendientes duplicadas (`409`), guardado de `given_names`/`family_names` reales al activar la cuenta y revocación de invitaciones paralelas al aceptar.
     - `cancelInvitation`: exige colegio activo y filtro estricto de roles de personal (`404` para invitaciones `GUARDIAN`-only, `409` para consumidas/revocadas/expiradas), con auditoría `AUTH_INVITATION_REVOKED`.
     - `updateStaffAccount`: exige sesión con **MFA verificado** (`403`), bloquea auto-suspensión y auto-retiro de `ADMIN` (`422`), serializa cambios de administradores por colegio (`school-admins:${schoolId}`) garantizando ≥1 `ADMIN` activo restante (`409`), bloquea cuentas con `FOR UPDATE` + `expectedVersion` (`409`), preserva intacto el rol `GUARDIAN` si es cuenta dual, e incrementa `session_epoch` al suspender o retirar cualquier rol (revocación inmediata).
   - [`src/server/auth/staff_http.ts`](../../src/server/auth/staff_http.ts) y 4 rutas App Router (`GET /api/v1/staff`, `POST /api/v1/staff/invitations`, `POST /api/v1/staff/invitations/[id]/cancel`, `PATCH /api/v1/staff/[id]`): CSRF (`requireJsonOrigin`), `Idempotency-Key` UUID vía `runPgIdempotent` (sin persistir jamás `rawToken` ni `activationUrl` en `app.idempotency_records`), enlace `/access?flow=invitation#token=...` solo en creación fresca (`replayed: true, activationUrl: null` en reintentos) y cabeceras defensivas (`Cache-Control: private, no-store`, `Vary: Cookie`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`).
4. **Integración en `/workspace` (fiel a `ST-08` Revisión 02):**
   - [`public/workspace/staff.js`](../../public/workspace/staff.js), [`public/workspace/staff.css`](../../public/workspace/staff.css), [`public/workspace/workspace.js`](../../public/workspace/workspace.js) y [`public/workspace/index.html`](../../public/workspace/index.html): integrada bajo **Configuración → Personal del colegio** (conservando las 5 secciones raíz aprobadas), una sola vista limpia con directorio maestro-detalle, 3 roles claros, inspector «Qué puede hacer al ingresar», invitaciones de 72 h, diálogos de invitación y edición auditada con protección contra carreras (`loadSeq`, `safeRender`, recarga automática ante `409`, manejo de cierre con `Escape`), y retirada del sufijo obsoleto `· Tutor de sección`.

## Verificaciones ejecutadas
- **Migración:** `npx tsx db/cli.ts up` → `down 050_staff_invitation_names` → `up` — **PASS**.
- **Sintaxis cliente (sin pruebas de frontend ni navegador automático por instrucción del propietario):**
  - `node --check public/workspace/staff.js` — **PASS**
  - `node --check public/workspace/workspace.js` — **PASS**
- **Chequeo de tipos:** `npm run typecheck` (`tsc --noEmit`) — **PASS** (0 errores).
- **Pruebas nuevas:**
  - `tests/unit/staff-http.test.ts`: **5/5 PASS** (auth/admin 401/403, CSRF/Idempotency-Key/rechazo `GUARDIAN`, `activationUrl` con `?flow=invitation` sin persistir token en idempotencia + cabeceras defensivas, MFA obligatorio, rechazo de PATCH sin cambios).
  - `tests/integration/staff-st08-dec22.test.ts`: **5/5 PASS** en PostgreSQL real (directorio aislado del colegio sin `GUARDIAN`-only ni `token_hash`, invitación con nombre real + `acceptInvite` + operación automática `DEC-22` de `CONTROL_STAFF` en `WorkspaceService` y `GateService` sin `scope_grants`, anulación de invitación, edición preservando `GUARDIAN` + MFA + `409` + auto-lockout + revocación inmediata `session_epoch`, y regresiones de seguridad `ALTA-1`/`ALTA-2`/`MEDIA-3`/`MEDIA-5`).
- **Regresiones y reejecuciones enfocadas de backend (PostgreSQL real, `--no-file-parallelism`):**
  - `tests/integration/workspace-context.test.ts` (6/6 PASS, adaptado a `DEC-22`)
  - `tests/integration/auth-iam-01.test.ts` (10/10 PASS), `auth-iam-02.test.ts` (10/10 PASS), `auth-iam-03.test.ts` (8/8 PASS), `auth-iam-04.test.ts` (7/7 PASS)
  - `tests/integration/auth-access-st02.test.ts` (4/4 PASS, alineado con `ALTA-1` y concurrencia `acceptInvite`)
  - `tests/unit/gate-http.test.ts` (6/6 PASS), `tests/unit/classroom-http.test.ts` (5/5 PASS)
  - **Total verificado:** **66/66 pruebas distintas PASS** en 10 archivos.
- **Verificación independiente de seguridad y concurrencia (`verify`, subagente `faced395-f730-4c59-a6bf-cadf47051d81`):**
  - Pasada 1 detectó 7 hallazgos (`ALTA-1..2`, `MEDIA-3..6`, `BAJA-7`), todos remediados.
  - Pasada 2 verificó los 7 hallazgos como resueltos y detectó regresión `R1` en `tests/integration/auth-access-st02.test.ts`, remediada sin debilitar `ALTA-1`.
  - Pasada 3 confirmó `R1` y nota menor en disco con veredicto global final **`PASS`** (S1 `PASS`, S2 `PASS`, S3 `PASS`, 0 hallazgos abiertos).

## Riesgos y próximo ID elegible
- `Risk: item 1, 2, 3, 4 (migración aditiva 050, autenticación/MFA/roles/revocación inmediata de sesiones, contratos compartidos WorkspaceService/AuthService y bloqueos de concurrencia — mitigado con 66/66 pruebas backend en verde y verificación independiente Pass 3 PASS)`
- **Próximo ID elegible (`DEC-20`, Pantalla 4 de 6):** `T-UX-10-D` — Apoderados y vínculos (`ST-10`).

## Revisión React de E3 · 2026-12-01

**Estado:** DONE. El propietario aprobó el [prototipo de Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=226-549) con «integralo».

- `src/ui/screens/staff/` presenta cuentas e invitaciones con búsqueda y filtros en Administración → Personal del colegio. El acceso operativo se muestra según el rol, el estado de la cuenta y los canales habilitados.
- Los cambios se revisan en diálogos centrados y muestran un check cuando se verifica la respuesta. La edición de roles y estado usa el motivo y la versión exigidos por el API, y conserva el rol de apoderado. Un reintento incierto mantiene la clave y el cuerpo. Si la recarga falla temporalmente, el diálogo conserva el resultado o el reintento pendiente.
- **Regresión de backend:** `npm.cmd test -- tests/unit/staff-http.test.ts` — 5/5 PASS. **Pruebas nuevas:** no aplican al conservar el contrato del API y limitar las comprobaciones del frontend a tipos y fuente.
- **Tipado:** `npm.cmd run typecheck` — PASS inicial y PASS tras corregir el manejo de errores de recarga. **Verificación independiente:** detectó que una recarga fallida podía desmontar el diálogo. El recheck confirmó que los fallos transitorios conservan el estado y los 401/403 salen del módulo. S1–S4 PASS.
- **Risk: items 2, 3, 4** (permisos, diálogo compartido y recuperación de operaciones). La siguiente entrega del rediseño es E5, Aula docente.
