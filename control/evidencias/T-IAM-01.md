# Evidencia de tarea — T-IAM-01

- **ID:** T-IAM-01
- **Nombre:** Autenticación y sesión individual
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-IAM-01, TC-IAM-01-P (login válido, sesión, getMe y logout), TC-IAM-01-N (credenciales inválidas, cuenta desactivada, firma HMAC alterada, token expirado y revocación instantánea por cambio de epoch).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/03_actores_roles_y_permisos.md`, `docs/14_seguridad_privacidad_y_continuidad.md` (§2 Autorización y autenticación), `contracts/openapi.yaml` (`/auth/login`, `/auth/logout`, `/me`), `backlog/01_identidad.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Seguridad en almacenamiento de credenciales:** Agregada columna `password_hash` en `app.accounts` mediante la migración versionada y reversible `002_account_credentials.sql`. Hasheo implementado con `crypto.scryptSync` y sal aleatoria de 16 bytes con comparación segura en tiempo constante (`crypto.timingSafeEqual`) para mitigar ataques de temporización.
  - **Protección contra enumeración de cuentas:** Si el usuario no existe o no tiene hash, se devuelve un mensaje genérico seguro (`Credenciales inválidas`) con código 401 `UNAUTHORIZED`.
  - **Sesión segura basada en tokens firmados (HMAC-SHA256):** Token opaco firmado con `SESSION_SECRET` que incluye `{ accountId, epoch, expiresAt }`. Diseñado para transporte exclusivo en cookies `HttpOnly`, `Secure` y `SameSite: Lax`, eliminando el almacenamiento de JWT en `localStorage` para prevenir robo por XSS.
  - **Invalidación instantánea por `session_epoch`:** Cualquier incremento en `app.accounts.session_epoch` invalida en el acto todas las sesiones y tokens previamente emitidos sin requerir listas negras en memoria ni llamadas de red externas.
  - **Expiración autoritativa en el servidor:** La expiración se calcula y valida contra el reloj del servidor (`Clock`), fijada en 8 horas por defecto.
  - **Control de cuentas inactivas:** Cuentas con `active = FALSE` son rechazadas de inmediato con 403 `FORBIDDEN` tanto en el login como en llamadas posteriores a `getMe`.
  - **DTOs estrictos según OpenAPI:** `LoginInputSchema` (con formato email y rechazo de campos adicionales), `SessionViewSchema` (con roles canónicos, banderas de MFA y `expiresAt` en UTC) y `AckSchema`.

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 002_account_credentials`.
  - `npm run db:status`:
    - Salida: Ambas migraciones (`001_initial_foundation` y `002_account_credentials`) registradas como APLICADAS.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/auth-iam-01.test.ts` con 10 pruebas cubriendo TC-IAM-01-P y TC-IAM-01-N. Fallo limpio observado por ausencia del servicio de autenticación.
  - **Fase GREEN:** Implementación de `src/server/contracts/dtos/auth.ts` y `src/server/auth/auth_service.ts`. Ejecución con 55/55 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba: [`tests/integration/auth-iam-01.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/auth-iam-01.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 45 pruebas pasando en 4 archivos.
- **Pruebas nuevas en esta tarea:** 10 pruebas precisas creadas y verificadas:
  - 3 pruebas de escenario positivo TC-IAM-01-P:
    - Login con credenciales válidas retorna `SessionView` con roles vigentes y token firmado.
    - `getMe` con token válido retorna contexto y roles sin filtrar campos sensibles ni contraseñas.
    - `logout` invalida la sesión e impide llamadas subsiguientes a `getMe` (retorna 401).
  - 7 pruebas de escenario negativo TC-IAM-01-N:
    - Login con contraseña errónea falla con 401 `UNAUTHORIZED`.
    - Login con email inexistente falla con 401 genérico sin enumerar cuentas.
    - Login con cuenta suspendida (`active = false`) falla con 403 `FORBIDDEN`.
    - `getMe` con token cuya firma HMAC fue adulterada falla con 401 `UNAUTHORIZED`.
    - `getMe` con token expirado (verificado avanzando el reloj) falla con 401 `UNAUTHORIZED`.
    - Incremento de `session_epoch` en base de datos revoca inmediatamente sesiones existentes en todos los dispositivos.
    - `LoginInputSchema` rechaza payloads malformados, sin contraseña o con campos adicionales inesperados.
- **Total acumulado:** **55 pruebas pasando** al 100 % en 5 archivos (tiempo de ejecución: 2.66 s).

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgos:** Ninguno. El servicio valida contra la base de datos PostgreSQL real y respeta el principio de deny-by-default.
- **Siguiente tarea elegible (orden estricto):**
  - **`T-IAM-02`** — Invitación y recuperación (invitación de un solo uso, contacto verificado y recuperación institucional; correo de acceso separado de asistencia según RF-IAM-02).
