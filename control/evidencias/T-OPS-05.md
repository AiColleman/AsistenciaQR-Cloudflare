# Evidencia de Implementación: T-OPS-05 (RF-OPS-05)

## Datos de la Tarea
- **ID:** T-OPS-05
- **Requisito:** RF-OPS-05 (Panel y control de jobs)
- **Operaciones:** `listJobs(actorId, schoolId, query?)`, `retryJob(actorId, schoolId, jobId, reason)`, `runInternalJob(actorId, schoolId, input)`, `advanceJobStep(jobId, workerId, stepDelta, newCheckpoint, totalEstimated?, markComplete?)`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/job.ts` (`JobStatusSchema`, `JobItemSchema`, `JobPageSchema`, `ListJobsQuerySchema`, `ListJobsInput`, `RunInternalJobInputSchema`, `JobItem`, `JobPage`)
- **Módulos:**
  - `src/server/contracts/dtos/job.ts` (contratos y esquemas DTO según docs/18 §1, §3 y RF-OPS-05)
  - `src/server/contracts/dtos/index.ts` (exportación centralizada de DTOs de jobs)
  - `src/server/operations/job_service.ts` (servicio de gestión de jobs en `app.job_runs`, reintento idempotente con auditoría y control de scheduler)
  - `tests/integration/jobs-ops-05.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `ca4a378`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 32 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`)
- **Pruebas implementadas en esta tarea:** 11 pruebas (4 positivas `TC-OPS-05-P`, 7 negativas `TC-OPS-05-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-05:** 43 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (11/11 passing en 2.38s)

## Comportamiento Implementado
1. **Listado Paginado y Filtrado por Estado (TC-OPS-05-P-01):**
   - **Aceptación positiva:** «Admin lista jobs, reintenta fallido con motivo».
   - **Verificado:** Consulta paginada (`cursor` + `limit`) sobre `app.job_runs` permitiendo filtrado opcional por `state` (`PENDING`, `RUNNING`, `SUCCEEDED`, `FAILED`, `CANCELLED`). Devuelve lista mapeada a `JobItem` con metadata de ejecución, progreso (`processed`/`total`), timestamps e historial de checkpoints.

2. **Reintento Idempotente con Motivo y Concurrencia Optimista (TC-OPS-05-P-02):**
   - **Aceptación positiva:** Administrador reintenta un job en estado `FAILED`, `CANCELLED` o con lease expirado.
   - **Verificado:** Valida `VersionedReason` (mínimo 10 caracteres y `expectedVersion` coincidente). Actualiza el estado del job a `PENDING`, limpia errores y leases, incrementa la versión e inserta el evento inmutable de auditoría `JOB_RETRY` en `app.audit_events` con el motivo formal y detalles del estado previo.

3. **Reanudación Segura sin Duplicación de Efectos (TC-OPS-05-P-03):**
   - **Aceptación positiva:** «Reanudar importación/exportación/cierre no duplica efecto».
   - **Verificado:** Al reintentar o reanudar jobs complejos (importación de nómina, exportación de reportes, cierre diario masivo), el campo `checkpoint` (`JSONB`) y el contador `processed` se preservan intactos. El worker retoma exactamente desde el último offset registrado sin reiniciar desde cero ni reinsertar registros previamente procesados.

4. **Invocación de Scheduler Interno con Concurrencia Segura (TC-OPS-05-P-04):**
   - **Aceptación positiva:** Credencial `SERVICE` o administrador `ADMIN` registra e invoca ejecuciones de jobs del sistema (limpieza, outbox relay, sincronización).
   - **Verificado:** Asigna leases de singleton garantizando que no se ejecuten dos instancias simultáneas del mismo job con lease vigente.

5. **Invariante de Seguridad y Rechazos Obligatorios (TC-OPS-05-N-01 a TC-OPS-05-N-07):**
   - **Negativo / fallo obligatorio:** «Usuario no administrativo no invoca scheduler interno».
   - **Verificado:** Intentos de ejecución o administración por parte de `TEACHER`, `GUARDIAN` o usuarios sin rol administrativo/servicio son rechazados inmediatamente con `ForbiddenError` (HTTP 403).
   - Incompatibilidad de versión (`expectedVersion` != `version` actual) lanza `ConflictError` (HTTP 409).
   - Intento de reintentar un job exitoso (`SUCCEEDED`) lanza `ConflictError` (HTTP 409).
   - Invocación concurrente de job homónimo activo con lease vigente lanza `ConflictError` (HTTP 409).
   - Job inexistente lanza `NotFoundError` (HTTP 404).
   - Motivo menor a 10 caracteres lanza `ValidationError` (HTTP 400).

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/jobs-ops-05.test.ts`
- **Resultados:** 11 tests ejecutados, 11 exitosos (100% GREEN) en 2.38s sobre PostgreSQL 18.6 real:
  - `TC-OPS-05-P-01`: Administrador lista jobs con filtrado por estado y paginación (listJobs).
  - `TC-OPS-05-P-02`: Administrador reintenta un job fallido con motivo válido y control de versión (retryJob).
  - `TC-OPS-05-P-03`: Reanudar importación/exportación/cierre no duplica efecto (checkpoint preservado y procesamiento idempotente).
  - `TC-OPS-05-P-04`: Credencial de servicio o administrador invoca scheduler de job interno (runInternalJob).
  - `TC-OPS-05-N-01`: Usuario no administrativo no invoca scheduler interno (Invariante obligatorio de seguridad).
  - `TC-OPS-05-N-02`: Usuario no administrativo intentando listar o reintentar jobs es rechazado con ForbiddenError.
  - `TC-OPS-05-N-03`: Reintentar un job con versión concurrente incompatible lanza ConflictError.
  - `TC-OPS-05-N-04`: Reintentar un job que ya concluyó exitosamente (SUCCEEDED) lanza ConflictError.
  - `TC-OPS-05-N-05`: Invocación concurrente de job homónimo activo con lease vigente lanza ConflictError.
  - `TC-OPS-05-N-06`: Reintentar job inexistente lanza NotFoundError.
  - `TC-OPS-05-N-07`: Motivo de reintento menor a 10 caracteres lanza ValidationError.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores (código de salida 0).

## Archivos Afectados
- `src/server/contracts/dtos/job.ts` (contratos y tipos de jobs y queries)
- `src/server/contracts/dtos/index.ts` (exportación centralizada)
- `src/server/operations/job_service.ts` (implementación del servicio de jobs)
- `tests/integration/jobs-ops-05.test.ts` (suite de pruebas TDD de integración)
- `odd/tasks/operacion-seguridad-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-OPS-05.md` (este documento de evidencia)
