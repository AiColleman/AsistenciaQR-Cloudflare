# Evidencia de Implementación: T-NF-07 (RNF-07)

## Datos de la Tarea
- **ID:** T-NF-07
- **Requisito:** RNF-07 (Mantenibilidad y contratos)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `analyzeRuleChangeImpact`, `assertContractUiApiParity`, `executeProductionChange`, `buildMaintainabilityReport`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/maintainability.ts` (`RuleDefinitionSchema`, `RuleImpactAnalysisSchema`, `ContractParityCheckSchema`, `ProductionChangeRequestSchema`, `ProductionChangeResultSchema`, `MaintainabilityReportSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de esquemas de mantenibilidad y contratos)
- **Módulos y Entidades:**
  - `src/server/operations/maintainability_service.ts` (servicio de análisis de impacto de reglas de negocio, paridad estricta UI/API, cambios auditados con OCC en producción y catálogo institucional)
  - `tests/integration/maintainability-contracts-nf-07.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`, `app.audit_events`
- **Commit de código:** `02e9074`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 38 pruebas (5 de T-NF-01, 6 de T-NF-02, 6 de T-NF-03, 6 de T-NF-04, 7 de T-NF-05, 8 de T-NF-06)
- **Pruebas implementadas en esta tarea:** 8 pruebas (4 positivas `TC-RNF-07-P`, 4 negativas de fallo obligatorio `TC-RNF-07-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-07:** 46 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (8/8 passing en 3.60s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Análisis de impacto de cambios de reglas de negocio (TC-RNF-07-P-01):**
   - **Criterio de aceptación positivo obligatorio:** «Cambio de regla identifica tareas, consumidores y pruebas afectados».
   - Mapeo institucional estructurado de las reglas fundacionales del proyecto (`RN-01` a `RN-06`).
   - `analyzeRuleChangeImpact` identifica con exactitud:
     - Tareas del backlog afectadas (ej. `RN-01` afecta `T-GAT-01`, `T-CLA-01`, `T-SUP-01`, `T-NF-01`, `T-OPS-09`).
     - Consumidores de software alcanzados (`GateScanPwa`, `ClassroomRollCallPwa`, `DiscrepancyWorker`).
     - Suites de pruebas impactadas (`gate-attendance.test.ts`, `concurrency-integrity-nf-01.test.ts`).
     - Nivel de impacto (`BREAKING`, `HIGH`, `MEDIUM`, `LOW`), requerimiento de migración SQL y necesidad de revisión visual en Stitch.

2. **Paridad estricta entre contratos API y especificaciones UI (TC-RNF-07-P-02):**
   - Comparación profunda entre reglas de validación del backend y esquemas de interfaz frontend.
   - Verificación de paridad exacta en formatos, longitudes, modos y campos obligatorios (0 discrepancias).

3. **Edición controlada en producción con OCC y trazabilidad inmutable (TC-RNF-07-P-03):**
   - Mutaciones sobre entidades en entorno de producción exigen control de concurrencia optimista (`expectedVersion`).
   - Incremento atómico de versión en base de datos (`version = expectedVersion + 1`).
   - Registro inmutable obligatorio en `app.audit_events` (`PRODUCTION_CHANGE_APPLIED`) detallando autor, motivo formal de cambio, versión anterior y cambios aplicados.

4. **Reporte consolidado institucional de mantenibilidad (TC-RNF-07-P-04):**
   - Emisión de reporte formal con versión de catálogo de reglas, contratos en paridad activa y certificación de cumplimiento normativo RNF-07.

5. **Invariante Negativo Obligatorio: Rechazo de reglas divergentes entre UI y API (TC-RNF-07-N-01):**
   - *«No crear reglas distintas en UI/API»* (docs/04, docs/11, docs/13, backlog/13).
   - `MaintainabilityService.assertContractUiApiParity` detecta discrepancias de reglas entre frontend y backend (ej. formato de token, TTLs distintos o modos incompatibles) y bloquea el despliegue lanzando un [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) detallado con cada disparidad encontrada.

6. **Invariante Negativo Obligatorio: Rechazo de edición en producción sin motivo o con motivo insuficiente (TC-RNF-07-N-02):**
   - *«No editar producción sin historial»* (docs/04, docs/11, docs/13).
   - Cambios con motivo vacío o menor a 10 caracteres son rechazados de forma inmediata impidiendo modificaciones anónimas o sin sustento auditable.

7. **Invariante Negativo Obligatorio: Prevención de sobreescritura concurrente sin historial en producción (TC-RNF-07-N-03):**
   - Intentos de aplicar modificaciones en producción aportando una versión desactualizada (`expectedVersion` desfasado) son rechazados categóricamente con [ConflictError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

8. **Detección de reglas no catalogadas (TC-RNF-07-N-04):**
   - Intentos de invocar análisis sobre identificadores no reconocidos en el catálogo institucional lanzan [NotFoundError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).
