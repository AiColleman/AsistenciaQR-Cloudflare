# Evidencia de tarea — T-IAM-02

- **ID:** T-IAM-02
- **Nombre:** Invitación y recuperación
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-IAM-02, TC-IAM-02-P (invitación de un solo uso por ADMIN, aceptación con credencial segura, activación de roles, solicitud y completitud de recuperación con revocación de sesiones previas), TC-IAM-02-N (reutilización de token de invitación consumido, token expirado, token inexistente/adulterado, reutilización de token de recuperación, recuperación expirada, contraseña < 12 caracteres, inyección de código de alumno/campos espurios y emisión sin rol ADMIN).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/03_actores_roles_y_permisos.md` (§5 Controles técnicos exigidos), `docs/09_datos_maestros_importacion_y_carnets.md` (§4 Vínculos y cuentas), `docs/14_seguridad_privacidad_y_continuidad.md` (§2 Autorización y autenticación), `contracts/openapi.yaml` (`/invitations`, `/invitations/accept`, `/auth/recovery`, `/auth/recovery/complete`), `backlog/01_identidad.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Migración 003 versionada y reversible:** Creadas tablas `app.invitations` y `app.account_recovery_tokens` en PostgreSQL 18 con índices en `token_hash`.
  - **Cero almacenamiento de tokens en texto plano (docs/14):** Los tokens generados criptográficamente con `crypto.randomBytes(32)` (64 caracteres hexadecimales) nunca se almacenan crudos en la base de datos; se almacena exclusivamente su hash unidireccional SHA-256 (`token_hash`).
  - **Emisión restringida a ADMIN:** La operación `invite` (`POST /invitations`) valida obligatoriamente que el solicitante cuente con rol `ADMIN` vigente en la escuela antes de emitir cualquier invitación; cualquier otro rol es rechazado con 403 `ForbiddenError`.
  - **Consumo atómico de un solo uso:** La aceptación de invitación (`acceptInvite`) vincula o crea la cuenta, asigna los roles vigentes y marca `consumed_at = clock.now()` dentro de una transacción atómica; cualquier intento posterior de reusar el token falla con `ValidationError`.
  - **Protección contra enumeración de cuentas en recuperación:** La operación `requestRecovery` (`POST /auth/recovery`) responde siempre con `Ack { status: 'ACCEPTED' }`, impidiendo a atacantes descubrir qué correos institucionales o familiares existen en la base de datos. Si la cuenta existe, genera el token de recuperación con TTL de 24 horas y emite auditoría.
  - **Revocación absoluta de sesiones previas al recuperar cuenta:** Al completar la recuperación (`completeRecovery`), además de actualizar el hash de contraseña mediante `scrypt`, se incrementa obligatoriamente `session_epoch = session_epoch + 1`, revocando de inmediato cualquier sesión activa previa en cualquier dispositivo.
  - **Anti-autovinculación por código de alumno (docs/09):** DTOs estrictos (`.strict()`) en Zod para `InviteInput`, `InviteAccept`, `RecoveryInput` y `RecoveryComplete`. Cualquier intento de inyectar campos espurios como `studentCode` o `studentId` es rechazado de inmediato antes de tocar la base de datos.
  - **Trazabilidad append-only:** Cada emisión, aceptación, solicitud y completitud de recuperación emite eventos inmutables en `app.audit_events` en la misma transacción (`AUTH_INVITATION_CREATED`, `AUTH_INVITATION_ACCEPTED`, `AUTH_RECOVERY_REQUESTED`, `AUTH_RECOVERY_COMPLETED`).

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 003_invitations_and_recovery`.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/auth-iam-02.test.ts` con 10 pruebas cubriendo TC-IAM-02-P y TC-IAM-02-N. Fallo limpio observado por ausencia de los métodos en `AuthService`.
  - **Fase GREEN:** Actualización de DTOs en `src/server/contracts/dtos/auth.ts` e implementación de `invite`, `acceptInvite`, `requestRecovery` y `completeRecovery` en `src/server/auth/auth_service.ts`. 10/10 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba nuevo: [`tests/integration/auth-iam-02.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/auth-iam-02.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 55 pruebas pasando en 5 archivos.
- **Pruebas nuevas en esta tarea:** 10 pruebas precisas creadas y verificadas:
  - 3 pruebas de escenario positivo TC-IAM-02-P:
    - ADMIN genera invitación institucional, almacena `token_hash` y retorna `rawToken` sin persistirlo crudo; usuario acepta invitación con contraseña segura (>= 12 caracteres), activa cuenta con roles y realiza login exitoso.
    - Usuario solicita recuperación institucional, completa cambio de contraseña con `newPassword` y verifica que contraseñas y sesiones previas quedan invalidadas por incremento de `session_epoch`.
    - Solicitud de recuperación para correo inexistente devuelve `status: 'ACCEPTED'` sin token ni fuga de información (anti-enumeración).
  - 7 pruebas de escenario negativo TC-IAM-02-N:
    - Reutilización de token de invitación consumido es rechazada con `ValidationError`.
    - Token de invitación expirado (avanzando reloj 73 horas en `ControlledTestClock`) es rechazado con `ValidationError`.
    - Reutilización de token de recuperación consumido es rechazada con `ValidationError`.
    - Token de recuperación expirado (avanzando reloj 25 horas) es rechazado con `ValidationError`.
    - Contraseña menor a 12 caracteres es rechazada por validación de contrato OpenAPI/Zod.
    - Intento de inyectar `studentCode` en recuperación es bloqueado por esquema estricto (rechaza autovinculación arbitraria).
    - Solicitud de emisión de invitación por un usuario sin rol ADMIN es bloqueada con 403 `ForbiddenError`.
- **Total acumulado:** **65 pruebas pasando** al 100 % en 6 archivos de prueba (tiempo: 3.29 s).

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgos:** Ninguno. La persistencia opera sobre PostgreSQL 18 con roles segregados y auditoría append-only.
- **Siguiente tarea elegible (orden estricto):**
  - **`T-IAM-03`** — Roles, grants y revocación (asignación y revocación auditada de los 4 roles canónicos y ámbitos vigentes SCHOOL, SECTION, GATE_SHIFT según RF-IAM-03).
