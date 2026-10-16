# Evidencia de Implementación: T-OPS-10 (RF-OPS-10)

## Datos de la Tarea
- **ID:** T-OPS-10
- **Requisito:** RF-OPS-10 (Despliegue reproducible)
- **Operaciones:** `bootstrapSyntheticEnvironment`, `verifyEnvironmentConfiguration`, `validateMigrationDeployment`, `assertSafeMigrationDeployment`, `validateBillingConfig`, `assertNoBillingEnabled`, `verifyRollbackCompatibility`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/deployment.ts` (`DeploymentEnvironmentSchema`, `SyntheticEnvironmentOptionsSchema`, `SyntheticEnvironmentManifestSchema`, `EnvironmentConfigCheckSchema`, `MigrationDeploymentPlanSchema`, `BillingConfigSchema`, `RollbackCheckResultSchema`)
- **Módulos:**
  - `src/server/contracts/dtos/deployment.ts` (contratos formales de bootstrap sintético, variables requeridas, planes de migración y facturación)
  - `src/server/contracts/dtos/index.ts` (re-exportación de DTOs de despliegue)
  - `src/server/operations/deployment_service.ts` (servicio de bootstrap reproducible, validación de variables de entorno, guardias de migración destructiva y facturación)
  - `tests/integration/deployment-ops-10.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `9e83c6a`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 82 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`, 12 de `T-OPS-06`, 10 de `T-OPS-07`, 7 de `T-OPS-08`, 10 de `T-OPS-09`)
- **Pruebas implementadas en esta tarea:** 10 pruebas (5 positivas `TC-OPS-10-P`, 5 negativas y de seguridad `TC-OPS-10-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-10:** 92 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (10/10 passing en 0.87s)

## Comportamiento Implementado
1. **Bootstrap de Entorno Sintético Documentado (TC-OPS-10-P-01, P-02):**
   - **Criterio de aceptación positivo obligatorio:** «Desde repositorio limpio se prepara entorno sintético documentado».
   - Inicialización atómica y reproducible de colegio sintético documentado, años lectivos, niveles (Primaria/Secundaria), turnos (Mañana/Tarde), grados y secciones con identificadores canónicos.
   - Generación de usuarios de prueba por rol (Admin, Teacher, Guardian) con contraseñas seguras y fijadas para entornos de desarrollo y sandbox.
   - Generación de estudiantes sintéticos (`ALU-SYN-xxxx`) matriculados en secciones y vinculados con apoderados legales (`LEGAL_GUARDIAN`), garantizando `syntheticDataConfirmed: true` y **cero datos reales de menores** (cumplimiento estricto de docs/05, docs/14 y RF-OPS-10).
   - Registro inmutable del bootstrap en `app.audit_events` como `SYNTHETIC_ENVIRONMENT_BOOTSTRAPPED`.

2. **Verificación de Entorno y Variables Requeridas (TC-OPS-10-P-03):**
   - Comprobación de variables obligatorias por nombre (`NODE_ENV`, `DATABASE_URL`, `DATABASE_MIGRATION_URL`, `SESSION_SECRET`, `COOKIE_SECRET`).
   - Comprobación de aislamiento: verifica que en entornos de desarrollo/test la base de datos no apunte a hosts o esquemas de producción (`isolatedDbConfirmed: true`).

3. **Compatibilidad de Rollback y Migraciones Ordinarias (TC-OPS-10-P-04, P-05):**
   - Autoriza migraciones no destructivas cuando cuentan con su correspondiente script `.down.sql`.
   - `verifyRollbackCompatibility` valida la existencia y consistencia de los archivos de reversión para permitir rollback seguro ante fallas de despliegue.

4. **Guardia de Migraciones Destructivas (TC-OPS-10-N-01, N-02, N-04):**
   - **Invariante negativo obligatorio:** «No desplegar migración destructiva sin respaldo/reconciliación ni habilitar gastos».
   - Detección automática de patrones destructivos de base de datos (`DROP TABLE`, `DROP COLUMN`, `TRUNCATE`).
   - Si se detecta una migración destructiva sin respaldo completo verificado reciente (<24h, RPO de docs/18) o sin plan de reconciliación formalmente aprobado, la migración es **inmediatamente bloqueada** con `ValidationError`.
   - Si una migración carece de archivo de reversión `.down.sql`, el despliegue es bloqueado de forma preventiva.

5. **Guardia de Gastos y Facturación en Fase 1 (TC-OPS-10-N-03):**
   - **Invariante negativo obligatorio:** «No habilitar gastos en Fase 1».
   - `validateBillingConfig` y `assertNoBillingEnabled` rechazan de forma estricta cualquier intento de activar `enableBilling: true`, planes con costo (`PAID_PRO`, `ENTERPRISE`) o proveedores de pago en Fase 1 con `ValidationError`.

6. **Detección de Secretos Débiles y Variables Faltantes (TC-OPS-10-N-05):**
   - Rechazo de configuraciones con variables requeridas vacías o secretos criptográficos con longitud menor a 32 caracteres.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/deployment-ops-10.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 0.87s sobre PostgreSQL 18.6 real:
  - `TC-OPS-10-P-01`: Desde repositorio limpio se prepara entorno sintético documentado completo.
  - `TC-OPS-10-P-02`: Garantiza que los fixtures sintéticos no contienen datos de menores reales.
  - `TC-OPS-10-P-03`: verifyEnvironmentConfiguration valida variables requeridas y aislamiento de base de datos.
  - `TC-OPS-10-P-04`: Migración no destructiva con archivo .down.sql es autorizada para despliegue.
  - `TC-OPS-10-P-05`: verifyRollbackCompatibility confirma scripts de rollback compatibles.
  - `TC-OPS-10-N-01`: Migración destructiva sin respaldo verificado reciente (<24h) es rechazada (Invariante Negativo obligatorio).
  - `TC-OPS-10-N-02`: Migración destructiva con respaldo pero sin plan de reconciliación aprobado es rechazada.
  - `TC-OPS-10-N-03`: Intentar habilitar facturación o billing automático en Fase 1 es rechazado (Invariante Negativo obligatorio).
  - `TC-OPS-10-N-04`: Migración sin archivo .down.sql correspondiente es bloqueada.
  - `TC-OPS-10-N-05`: verifyEnvironmentConfiguration detecta secretos débiles (<32 chars) y variables faltantes.

## Trazabilidad y Siguientes Pasos
- **Requisito satisfecho:** RF-OPS-10 (100%)
- **Siguiente tarea elegible en backlog:** `T-OPS-11` (Manuales, capacitación y transferencia, RF-OPS-11).
