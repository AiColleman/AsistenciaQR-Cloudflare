# Evidencia de Implementación: T-NF-05 (RNF-05)

## Datos de la Tarea
- **ID:** T-NF-05
- **Requisito:** RNF-05 (Recuperación operativa)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `measureRpoRto`, `reconcileUncertainInFlightOperation`, `certifyOperationalRecovery`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/recovery.ts` (`OperationalRecoveryTargetsSchema`, `RpoRtoMeasurementSchema`, `UncertainOperationReconciliationSchema`, `RecoveryCertificationInputSchema`, `RecoveryCertificationResultSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de contratos de recuperación y reconciliación)
- **Módulos y Entidades:**
  - `src/server/operations/recovery_evaluation_service.ts` (servicio de evaluación de RPO/RTO, reconciliación idempotente de resultados inciertos sin duplicados y certificación de postura de recuperación)
  - `tests/integration/recovery-operations-nf-05.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`, `app.levels`, `app.shifts`, `app.academic_years`, `app.grades`, `app.sections`, `app.students`, `app.gate_points`, `app.gate_days`, `app.gate_entries`, `app.class_sessions`, `app.class_results`, `app.backups`, `app.restore_rehearsals`, `app.idempotency_records`
- **Commit de código:** `3dc31a2`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 23 pruebas (5 de T-NF-01, 6 de T-NF-02, 6 de T-NF-03, 6 de T-NF-04)
- **Pruebas implementadas en esta tarea:** 7 pruebas (4 positivas `TC-RNF-05-P`, 3 negativas de fallo obligatorio `TC-RNF-05-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-05:** 30 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (7/7 passing en 1.52s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Medición determinista de RPO y RTO (TC-RNF-05-P-01):**
   - Medición exacta del desfase temporal de datos (RPO) respecto al último respaldo completado en almacenamiento secundario (`app.backups`).
   - Medición de la duración de restauración y verificación (RTO) a partir del registro del ensayo (`app.restore_rehearsals`).
   - Validación exitosa contra los objetivos normativos del piloto escolar establecidos en docs/18 y docs/20 DP-09:
     - RPO propuesto: 24 horas (1440 min) — observado en test: 120 min (`meetsRpo: true`).
     - RTO propuesto: 4 horas (240 min) — observado en test: 90 min (`meetsRto: true`).

2. **Reconciliación de resultados inciertos en puerta tras corte de red sin duplicados (TC-RNF-05-P-02):**
   - Ante timeout o desconexión del cliente móvil durante la confirmación de un ingreso en puerta, la retransmisión idéntica con el mismo `idempotencyKey` reconoce la operación preexistente en `app.idempotency_records`.
   - Se retorna el resultado canónico registrado (`status: 'RECONCILED'`, `duplicatePrevented: true`, `recordedInDatabase: true`) garantizando que el recuento de registros en `app.gate_entries` permanezca estrictamente en 1.

3. **Reconciliación de resultados inciertos en aula tras corte de red sin duplicados (TC-RNF-05-P-03):**
   - Mismo principio aplicado a la toma de asistencia en aula (`COMMIT_ROLL_CALL`), impidiendo la inserción de resultados duplicados en `app.class_results`.

4. **Certificación integral de recuperación operativa (TC-RNF-05-P-04):**
   - Emisión formal de reporte de certificación institucional cuando existe respaldo íntegro y ensayo de restauración verificado con todos sus controles (`both_attendances_verified`, `links_verified`, `artifacts_verified`, `sessions_and_closures_verified`).

5. **Invariante Negativo Obligatorio (TC-RNF-05-N-01):**
   - *«No confundir copia disponible con recuperación ensayada»* (docs/04, docs/18, docs/19, backlog/13).
   - `RecoveryEvaluationService.certifyOperationalRecovery` rechaza inmediatamente cualquier intento de certificar recuperación si solo existe un respaldo almacenado (`backupAvailable: true`) pero no se ha ejecutado ni certificado un ensayo de restauración (`isRehearsalCertified: false`), arrojando [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) explícito.

6. **Invariante Negativo Obligatorio por exceso de RPO/RTO (TC-RNF-05-N-02):**
   - El sistema rechaza la certificación si el respaldo supera el umbral de RPO institucional (por ejemplo, respaldo con antigüedad de 32 horas frente al límite de 24 horas).

7. **Invariante Negativo Obligatorio por ensayo fallido o incompleto (TC-RNF-05-N-03):**
   - Rechazo de certificación si el ensayo no superó la verificación de integridad de ambos controles (puerta y aula) o artefactos privados.
