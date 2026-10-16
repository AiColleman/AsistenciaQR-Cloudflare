# Evidencia de Implementación: T-OPS-09 (RF-OPS-09)

## Datos de la Tarea
- **ID:** T-OPS-09
- **Requisito:** RF-OPS-09 (Monitoreo y contingencia)
- **Operaciones:** `createIncident`, `resolveIncident`, `getIncident`, `liveness`, `readiness`, `getOperationalMetrics`, `verifyIncidentSegregationAndUnknowns`, `assertNoAutomatedAbsencesOrFakeSuccess`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/monitoring.ts` (`IncidentInputSchema`, `VersionedReasonSchema`, `IncidentAckSchema`, `HealthSchema`, `OperationalIncidentRecordSchema`, `OperationalMetricsSchema`)
- **Módulos:**
  - `src/server/contracts/dtos/monitoring.ts` (contratos formales de incidentes operativos, sondas de salud y métricas)
  - `src/server/contracts/dtos/index.ts` (re-exportación de DTOs de monitoreo)
  - `src/server/operations/monitoring_service.ts` (servicio de gestión de incidentes operativos, sondas de salud y consolidación de métricas sin PII)
  - `tests/integration/monitoring-ops-09.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `38917a4`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 72 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`, 12 de `T-OPS-06`, 10 de `T-OPS-07`, 7 de `T-OPS-08`)
- **Pruebas implementadas en esta tarea:** 10 pruebas (5 positivas `TC-OPS-09-P`, 5 negativas y de seguridad `TC-OPS-09-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-09:** 82 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (10/10 passing en 1.37s)

## Comportamiento Implementado
1. **Segregación de Incidentes Operativos y Calidad (TC-OPS-09-P-01, P-02):**
   - **Criterio de aceptación positivo obligatorio:** «Incidente distingue puerta/aula y mantiene resultados desconocidos visibles».
   - Registro de incidencias con contexto estricto (`GATE`, `CLASS`, `BOTH`) en `app.operational_incidents`.
   - La afectación en puerta (`GATE`) marca calidad `REQUIRES_REVIEW` o incidente activo en puerta sin contaminar ni bloquear sesiones de aula (`CLASS`).
   - Los resultados de asistencia desconocidos permanecen visibles en estado `PENDING` / `UNDETERMINED` y las sesiones de aula no cerradas permanecen `OPEN` o `PENDING`, sin cerrarse forzosamente ni fabricar ausencias automáticas.

2. **Resolución de Incidentes con Control de Concurrencia Optimista (OCC) y Auditoría (TC-OPS-09-P-03):**
   - Resolución restringida exclusivamente a roles directivos/administrativos (`ADMIN`, `SERVICE`).
   - Verificación de versión concurrente (`expectedVersion`).
   - Actualización atómica a estado `RESOLVED` con `ended_at`, incremento de versión y registro inmutable en `app.audit_events` como `INCIDENT_RESOLVED`.

3. **Sondas de Salud Liveness y Readiness (TC-OPS-09-P-04):**
   - **Liveness:** Sonda pública ligera incondicional (`status: 'UP'`) para balanceadores y Kubernetes.
   - **Readiness:** Sonda interna/de servicio que verifica conectividad activa con base de datos (`checks.database`) y reporta `DEGRADED` de forma precisa ante incidentes de infraestructura general (`context: 'BOTH'`).

4. **Consolidación de Métricas Sanitizadas sin PII (TC-OPS-09-P-05):**
   - `getOperationalMetrics` calcula latencia en tiempo real a base de datos, conteo de incidentes activos desglosados por contexto (`gate`, `class`, `both`), sesiones sin cierre, jobs pendientes, discrepancias de asistencia, antigüedad del último respaldo completado y estado del último simulacro de restauración.
   - Emite un resumen consolidado estructurado garantizando la ausencia total de nombres, códigos o PII de menores de edad (cumplimiento estricto de docs/05, docs/14 y RF-OPS-09).

5. **Invariantes Negativos Obligatorios (TC-OPS-09-N-01 a N-05):**
   - **Invariante negativo obligatorio:** «Caída técnica no produce éxito local ni faltas automáticas». Ante contingencia o caída de red/servidor, el sistema no sintetiza éxitos ficticios locales ni jobs de fondo marcan faltas automáticas (`ABSENT`).
   - Rechazo de registro de incidente por rol no autorizado (`GUARDIAN`) con `ForbiddenError`.
   - Rechazo de resolución de incidente por rol docente (`TEACHER`) con `ForbiddenError`.
   - Rechazo por colisión de versiones desactualizadas (`expectedVersion` divergente) con `ConflictError` (OCC).
   - Rechazo por motivo de incidente insuficiente (< 10 caracteres) con `ValidationError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/monitoring-ops-09.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 1.37s sobre PostgreSQL 18.6 real:
  - `TC-OPS-09-P-01`: Personal autorizado crea un incidente en GATE registrándolo en app.operational_incidents.
  - `TC-OPS-09-P-02`: Incidente distingue puerta y aula, manteniendo los resultados desconocidos visibles sin cerrar falsas faltas.
  - `TC-OPS-09-P-03`: Administrador resuelve incidente con control de concurrencia optimista (VersionedReason).
  - `TC-OPS-09-P-04`: Sondas de salud liveness (pública) y readiness (servicio) reportan estado real.
  - `TC-OPS-09-P-05`: getOperationalMetrics recopila métricas operativas de latencia, sesiones e incidentes sin exponer nombres de alumnos.
  - `TC-OPS-09-N-01`: Caída técnica no produce éxito local ni faltas automáticas (Invariante Negativo obligatorio).
  - `TC-OPS-09-N-02`: Apoderado (GUARDIAN) es rechazado con ForbiddenError al intentar registrar un incidente.
  - `TC-OPS-09-N-03`: Docente (TEACHER) es rechazado con ForbiddenError al intentar resolver un incidente.
  - `TC-OPS-09-N-04`: Resolver un incidente con version desactualizada falla con ConflictError (OCC).
  - `TC-OPS-09-N-05`: Registrar incidente con motivo menor a 10 caracteres falla con ValidationError.

## Trazabilidad y Siguientes Pasos
- **Requisito satisfecho:** RF-OPS-09 (100%)
- **Siguiente tarea elegible en backlog:** `T-OPS-10` (Despliegue reproducible y verificación de entorno sintético documentado, RF-OPS-10).
