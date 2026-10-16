# Evidencia de Implementación: T-NF-08 (RNF-08)

## Datos de la Tarea
- **ID:** T-NF-08
- **Requisito:** RNF-08 (Observabilidad verificable)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `recordFailedOperationTrace`, `investigateFailureByCorrelationId`, `emitTechnicalAlert`, `buildObservabilityReport`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/observability.ts` (`TraceStepSchema`, `FailedOperationTraceSchema`, `InvestigationResultSchema`, `TechnicalAlertPayloadSchema`, `TechnicalAlertInput`, `ObservabilityCertificationReportSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de esquemas de observabilidad)
- **Módulos y Entidades:**
  - `src/server/operations/observability_service.ts` (servicio de trazabilidad distribuida multi-capa por `correlationId`, investigación de causa raíz, sanitización estricta de alertas técnicas e invariantes anti-PII)
  - `tests/integration/observability-trace-nf-08.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`, `app.audit_events` (con disparador inmutable `audit_events_sanitize` que normaliza UUIDs y previene fugas de secretos)
- **Commit de código:** `bd6fe35`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 46 pruebas (T-NF-01 a T-NF-07)
- **Pruebas implementadas en esta tarea:** 8 pruebas (4 positivas `TC-RNF-08-P`, 4 negativas de fallo obligatorio `TC-RNF-08-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-08:** 54 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (8/8 passing en 2.56s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Localización de operación fallida por correlationId y eventos mínimos (TC-RNF-08-P-01):**
   - **Criterio de aceptación positivo obligatorio:** «Operación fallida localizable por correlationId y eventos mínimos».
   - Registro de fallos distribuidos vinculados a `correlation_id` (UUID normalizado en base de datos append-only `app.audit_events`).
   - Trazabilidad secuencial entre capas (`API`, `SERVICE`, `DATABASE`, `JOB`, `STORAGE`), registrando pasos ejecutados, timestamps y causa exacta del error (ej. `TRANSACTION_SERIALIZATION_FAILURE` en concurrencia).
   - `investigateFailureByCorrelationId` recupera el historial completo de eventos del fallo a partir del `correlation_id` y `school_id`, analizando causa raíz sin exponer datos personales de alumnos.

2. **Investigación de causa raíz multi-capa identificando capa origen del error (TC-RNF-08-P-02):**
   - Localización estructurada del origen del fallo en procesos asíncronos o de fondo (ej. `JOB` con lease de fencing expirado en cierre diario de sección).
   - Identificación de la capa origen, pasos asociados previos al fallo y estado de recuperabilidad.

3. **Emisión de alertas técnicas con métricas sin PII ni secretos (TC-RNF-08-P-03):**
   - Métricas e indicadores técnicos (saturación de pool de conexiones pg, latencias p95, timeouts) emitidos de forma segura.
   - Verificación de metadatos con `containsPii: false` y `containsSecrets: false`.

4. **Reporte consolidado institucional de observabilidad (TC-RNF-08-P-04):**
   - Emisión de reporte formal con verificación de trazabilidad distribuida por `correlationId`, alertas libres de PII y certificación de cumplimiento normativo RNF-08.

5. **Invariante Negativo Obligatorio: Rechazo de alertas técnicas con nombres de alumnos (TC-RNF-08-N-01):**
   - *«No exponer nombres/tokens en dashboard técnico o alertas»* (docs/14 §4, backlog/13).
   - `ObservabilityService.emitTechnicalAlert` inspecciona minuciosamente el mensaje y metadatos de alerta, bloqueando lanzando un [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) si detecta nombres de alumnos o patrones PII.

6. **Invariante Negativo Obligatorio: Rechazo de alertas técnicas con tokens, secretos o contraseñas (TC-RNF-08-N-02):**
   - *«No exponer nombres/tokens en dashboard técnico o alertas»* (docs/14 §4, backlog/13).
   - Detección y bloqueo categórico de tokens JWT, bearer tokens, contraseñas o credenciales en cargas de alertas técnicas.

7. **Invariante Negativo Obligatorio: Rechazo de métricas con campos de DNI o datos personales (TC-RNF-08-N-03):**
   - Bloqueo estricto de claves o propiedades en `metricsSnapshot` que intenten indexar DNI, nombres o referencias directas a menores.

8. **Búsqueda de correlationId inexistente arroja NotFoundError (TC-RNF-08-N-04):**
   - Consultas con correladores no registrados o ajenos al colegio fallan de forma segura con [NotFoundError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).
