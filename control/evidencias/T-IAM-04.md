# Evidencia de tarea — T-IAM-04

- **ID:** T-IAM-04
- **Nombre:** MFA y recuperación privilegiada
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-IAM-04, TC-IAM-04-P (ADMIN tiene mfaRequired: true en login/getMe, enrola TOTP RFC 6238 con URI compatible, verifica con código numérico de 6 dígitos obteniendo sesión verificada con mfaVerified: true, y ejecuta acciones administrativas sensibles protegidas como actualización de roles en updateAccount), TC-IAM-04-N (sesión sin MFA verificado es rechazada con 403 ForbiddenError al intentar modificar roles bajo la política ADMIN_MFA, código MFA incorrecto o expirado es rechazado con 401 AuthenticationError, código con formato inválido falla validación Zod, enrolamiento expirado con TTL de 10 minutos es rechazado con 400 ValidationError, y recuperación de contraseña vía completeRecovery no elimina ni elude el requisito de MFA para cuentas administradoras).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/03_actores_roles_y_permisos.md` (§5 Controles técnicos exigidos), `docs/14_seguridad_privacidad_y_continuidad.md` (§2 Autorización y autenticación, §2.2 Segundo factor y operaciones privilegiadas), `contracts/openapi.yaml` (`/auth/mfa/setup`, `/auth/mfa/verify`), `backlog/01_identidad.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Migración 005 versionada y reversible (`005_mfa_credentials.sql`):** Creación de las tablas `app.account_mfa` (almacenamiento seguro del secreto TOTP activo vinculado a la cuenta) y `app.mfa_enrollments` (enrolamientos pendientes con clave temporal y vencimiento estricto `expires_at`). Permisos otorgados a roles `asistencia_migrator` y `asistencia_app`. Script down correspondiente creado en `005_mfa_credentials.down.sql`.
  - **Implementación nativa de TOTP (RFC 6238 / RFC 4226):** Utilización de la librería estándar `node:crypto` (`createHmac('sha1', secret)` con truncamiento dinámico RFC 4226 y pasos de tiempo de 30 segundos). Cero dependencias externas adicionales, garantizando estabilidad y ligereza en el core. Generación de secretos aleatorios de 160 bits (20 bytes) codificados en Base32 (RFC 4648).
  - **Política de MFA para Administradores (`ADMIN`):** `mfaRequired` se evalúa de manera dinámica en el servidor: es mandatorio (`true`) para cualquier cuenta con rol `ADMIN` vigente O que cuente con credenciales en `app.account_mfa`. En el login inicial se emite con `mfaVerified: false`.
  - **Protección de acciones sensibles (`ADMIN_MFA` en `updateAccount`):** Toda modificación de roles (`input.roles !== undefined`) exige explícitamente una sesión con segundo factor validado (`mfaVerified === true`). Si una sesión administrativa intenta mutar roles sin haber completado MFA, el sistema aborta de inmediato con 403 `ForbiddenError`.
  - **Inmunidad a elusión por autoservicio:** Si un administrador solicita y completa la recuperación de cuenta (`requestRecovery` / `completeRecovery`), se actualiza su contraseña y se invalida la época de sesión previa, pero la política institucional de segundo factor persiste: su próximo inicio de sesión sigue exigiendo autenticación MFA para acceder a funciones privilegiadas.
  - **Auditoría inmutable:** Toda verificación y activación de MFA emite eventos append-only en `app.audit_events` (`AUTH_MFA_ENROLLED`).

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 005_mfa_credentials`.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/auth-iam-04.test.ts` con 7 pruebas cubriendo TC-IAM-04-P y TC-IAM-04-N. Fallo limpio observado por ausencia de los métodos `setupMfa`, `verifyMfa` y validaciones en `AuthService`.
  - **Fase GREEN:** Incorporación de DTOs `MfaInputSchema` y `MfaSetupSchema` en `src/server/contracts/dtos/auth.ts`, adición de campo `mfaVerified` en `SessionTokenPayload`, e implementación de `setupMfa`, `verifyMfa`, `generateTotpCode`, `generateTotpCodeForEnrollment` y salvaguarda en `updateAccount` dentro de `src/server/auth/auth_service.ts`. 7/7 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba nuevo: [`tests/integration/auth-iam-04.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/auth-iam-04.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 73 pruebas pasando en 7 archivos.
- **Pruebas nuevas en esta tarea:** 7 pruebas precisas creadas y verificadas:
  - 2 pruebas de escenario positivo TC-IAM-04-P:
    - ADMIN tiene `mfaRequired: true`; enrola MFA, verifica con código TOTP válido de 6 dígitos y obtiene sesión verificada con `mfaVerified: true`.
    - Sesión con MFA verificado permite ejecutar acciones administrativas sensibles (modificación de roles en `updateAccount`).
  - 5 pruebas de escenario negativo TC-IAM-04-N:
    - Sesión administrativa sin MFA verificado es rechazada con `ForbiddenError` al intentar modificar roles.
    - Código MFA incorrecto es rechazado con `AuthenticationError`.
    - Código MFA con formato inválido falla en validación Zod (longitud distinta de 6 o caracteres no numéricos).
    - Enrolamiento MFA expirado (tras avanzar el reloj más de 10 minutos) es rechazado con `ValidationError`.
    - Recuperación de contraseña (`completeRecovery`) no elimina ni elude el control MFA para la cuenta ADMIN.
- **Total acumulado:** **80 pruebas pasando** al 100 % en 8 archivos de prueba (tiempo: 3.15 s).
  - `tests/unit/clock-and-fixtures.test.ts` (12)
  - `tests/contract/contracts-and-adapters.test.ts` (26)
  - `tests/integration/db-foundation.test.ts` (5)
  - `tests/unit/smoke.test.ts` (2)
  - `tests/integration/auth-iam-01.test.ts` (10)
  - `tests/integration/auth-iam-02.test.ts` (10)
  - `tests/integration/auth-iam-03.test.ts` (8)
  - `tests/integration/auth-iam-04.test.ts` (7)

## 4. Culminación del Bloque 01 Identidad y siguiente tarea elegible
- **Estado del Bloque 01 Identidad:** 4/4 tareas COMPLETADAS (`T-IAM-01`, `T-IAM-02`, `T-IAM-03`, `T-IAM-04`).
- **Siguiente bloque y tarea elegible (orden estricto de backlog/00_indice.md):**
  - **Bloque 02 Estructura Escolar (`backlog/02_estructura_escolar.md`)**
  - **`T-SCH-01`** — Períodos lectivos y calendario escolar (año lectivo, términos bimestrales/trimestrales, días no laborables y excepciones).
