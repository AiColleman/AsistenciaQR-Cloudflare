# Evidencia de tarea — T-IAM-03

- **ID:** T-IAM-03
- **Nombre:** Roles, grants y revocación
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-IAM-03, TC-IAM-03-P (listAccounts, updateAccount con versión optimista, grantScope con vigencia, docente opera solo su sección autorizada y no secciones ajenas [anti-IDOR], revocación inmediata de ámbito vía revokeScope con cese instantáneo de acceso), TC-IAM-03-N (grant con fecha vencida no autoriza operar, cuenta suspendida pierde permisos aunque tenga grant vigente, rechazo 403 ForbiddenError para no-administradores, rechazo 409 ConflictError por versión desactualizada, rechazo ValidationError por motivo < 10 caracteres o campos extra, y rechazo NotFoundError para grants inexistentes).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/03_actores_roles_y_permisos.md` (§1 Roles canónicos, §2 Matriz normativa, §3 Grants y asignaciones, §5 Controles técnicos exigidos), `docs/14_seguridad_privacidad_y_continuidad.md` (§2 Autorización y autenticación), `contracts/openapi.yaml` (`/accounts`, `/accounts/{id}`, `/scope-grants`, `/scope-grants/{id}/revoke`), `backlog/01_identidad.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Migración 004 versionada y reversible (`004_scope_grants_version_and_types.sql`):** Agregada columna `version INT NOT NULL DEFAULT 1` para control de concurrencia optimista y `revoked_at TIMESTAMPTZ` para revocación instantánea e inmutable en `app.scope_grants`. Actualizada restricción `chk_grant_scope_type` para soportar todos los ámbitos del modelo escolar (`SCHOOL`, `SECTION`, `GATE_SHIFT`, `GATE_POINT`, `SHIFT`).
  - **Autorización en tiempo real contra PostgreSQL (docs/03):** Se implementó el método `canPerform(accountId, permission, context)` en `AuthService`. Nunca se confía en claims viejos del token ni en campos del cliente: se verifica en el servidor que la cuenta esté activa (`active = true`), que cuente con rol `ADMIN` transversal O con una concesión explícita vigente (`valid_from <= today AND (valid_to IS NULL OR valid_to >= today) AND revoked_at IS NULL`) que coincida con el `scope_type` y `scope_id` del objeto solicitado.
  - **Aislamiento riguroso e inmunidad a IDOR (TC-IAM-03-P):** Un docente autorizado para la Sección A no puede operar en la Sección B ajena. Al evaluar permisos sobre la Sección B, `canPerform` devuelve de forma estricta `false`, bloqueando la operación.
  - **Revocación sin depender de expiración de tokens:** `revokeScope` marca de forma inmediata `revoked_at = clock.now()` e incrementa `version = version + 1`. Cualquier consulta de permisos en el mismo instante cesa de conceder acceso, sin esperar a que venza la sesión del usuario.
  - **Suspensión de cuentas con invalidación de sesiones:** Si `updateAccount` modifica `active = false`, además de bloquear nuevos accesos incrementa `session_epoch = session_epoch + 1`, terminando inmediatamente cualquier sesión previa en todos los dispositivos.
  - **Control de concurrencia optimista (409 ConflictError):** Tanto `updateAccount` como `revokeScope` validan `expectedVersion`. Cualquier modificación concurrente con una versión desactualizada es abortada con `ConflictError`.
  - **Auditoría inmutable de gobierno de acceso:** Toda creación de grant, actualización de cuenta y revocación emite eventos atómicos en `app.audit_events` (`AUTH_ACCOUNT_UPDATED`, `AUTH_SCOPE_GRANTED`, `AUTH_SCOPE_REVOKED`).

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 004_scope_grants_version_and_types`.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/auth-iam-03.test.ts` con 8 pruebas cubriendo TC-IAM-03-P y TC-IAM-03-N. Fallo limpio observado por ausencia de los métodos en `AuthService`.
  - **Fase GREEN:** Actualización de DTOs en `src/server/contracts/dtos/auth.ts` y `src/server/contracts/dtos/common.ts`, e implementación de `listAccounts`, `updateAccount`, `grantScope`, `revokeScope` y `canPerform` en `src/server/auth/auth_service.ts`. 8/8 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba nuevo: [`tests/integration/auth-iam-03.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/auth-iam-03.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 65 pruebas pasando en 6 archivos.
- **Pruebas nuevas en esta tarea:** 8 pruebas precisas creadas y verificadas:
  - 2 pruebas de escenario positivo TC-IAM-03-P:
    - ADMIN lista cuentas institucionales con paginación y actualiza roles/estado con control optimista de versión (`expectedVersion`) y motivo auditable.
    - ADMIN otorga grant de registro de aula (`class.scan`) para sección específica; docente opera exitosamente su sección autorizada, se comprueba rechazo en sección ajena (aislamiento anti-IDOR), y al invocar `revokeScope` pierde acceso inmediatamente.
  - 6 pruebas de escenario negativo TC-IAM-03-N:
    - Grant con vigencia vencida en el tiempo no concede autorización (`canPerform` -> `false`).
    - Cuenta suspendida (`active = false`) pierde acceso en tiempo real a pesar de tener grant vigente.
    - Intentos de listar cuentas, otorgar ámbito o actualizar cuenta por un usuario sin rol ADMIN son bloqueados con 403 `ForbiddenError`.
    - Intentos de actualizar cuenta o revocar grant con versión desactualizada son rechazados con 409 `ConflictError`.
    - Validación estricta de DTOs en Zod rechaza motivos menores a 10 caracteres o presencia de campos adicionales no autorizados.
    - Intento de revocar un grant inexistente es rechazado con 404 `NotFoundError`.
- **Total acumulado:** **73 pruebas pasando** al 100 % en 7 archivos de prueba (tiempo: 3.88 s).

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgos:** Ninguno. La persistencia opera sobre PostgreSQL 18 con roles segregados y auditoría append-only.
- **Siguiente tarea elegible (orden estricto):**
  - **`T-IAM-04`** — MFA y recuperación privilegiada (autenticación multifactor para administradores y confirmaciones para operaciones críticas según RF-IAM-04).
