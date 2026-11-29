# Evidencia de Implementación — T-GAT-06: Cierre y calidad de puerta

## 1. Identificación y Requisitos
- **Tarea:** `T-GAT-06`
- **Requisito Funcional:** `RF-GAT-06` (y soporte a RF-OPS-05, RF-OPS-09, docs/05, docs/12 y docs/18)
- **Bloque:** 06 — Control de Ingreso y Puerta
- **Fecha de Verificación:** 2026-10-14
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Cierre de Jornada y Consolidación de Calidad (`closeGateDay`):**
   - El cierre de jornada bloquea la fila de `app.gate_days` y actualiza atómicamente el estado a `CLOSED`.
   - Desactiva todos los contextos de escaneo activos vinculados a la jornada (`active = FALSE`, `ended_at = now`).
   - Expira de inmediato cualquier ficha de vista previa que hubiera quedado en estado `PENDING` (`app.scan_previews.state = 'EXPIRED'`).
   - Audita el evento `GATE_DAY_CLOSED` en `app.audit_events`.
2. **Cálculo de Estados de Padrón y Separación Estricta Puerta-Aula (`getGateExpectedWithStatus`):**
   - Se evalúa cada estudiante del padrón esperado inmutable:
     - `ENTRY`: Si el estudiante cuenta con un ingreso confirmado activo (`status = 'ACTIVE'`), reportando su puntualidad (`ON_TIME` | `LATE`) y método (`QR` | `MANUAL`).
     - `EXEMPT`: Si el estudiante cuenta con exención médica o administrativa autorizada para puerta.
     - `NO_ENTRY`: Si el estudiante esperado no registró ingreso por puerta.
   - **Regla Crítica Normativa:** El estado `NO_ENTRY` de puerta jamás crea, deduce ni fabrica ausencias de aula (`ABSENT`) automáticas. Puerta y aula son registros completamente independientes.
3. **Idempotencia Estricta del Cierre de Jornada:**
   - Si la jornada de puerta ya se encuentra cerrada (`state === 'CLOSED'`), múltiples ejecuciones consecutivas (manuales o por jobs periódicos) retornan el resumen consolidado existente de manera idempotente sin modificar `version`, `closed_at` ni duplicar eventos de auditoría.
4. **Evaluación de Calidad Operativa y Escenarios Negativos (TC-GAT-06-N):**
   - **Caída General / Sin Ingresos:** Si una jornada cuenta con estudiantes esperados (`totalExpected > 0`) pero registra 0 ingresos (`totalEntries === 0`), el cierre asigna automáticamente `qualityStatus = 'REQUIRES_REVIEW'` para alertar a las autoridades del plantel de una posible falla operativa o técnica sin emitir conclusiones falsas de asistencia.
   - **Incidentes Operativos Activos (`app.operational_incidents`):** Si existe un incidente reportado activo en el ámbito de la jornada o institución (ej. corte eléctrico masivo, caída de enlace, lector dañado), el cierre asigna `qualityStatus = 'REQUIRES_REVIEW'`.
5. **Ejecución Segura de Jobs Internos (`runInternalJob`):**
   - Se implementa `runInternalJob('gate-closure')` con control estricto de roles (`ForbiddenError` si es invocado por roles no autorizados como apoderados o estudiantes).
   - Allowlist cerrada de jobs admitidos (`['gate-closure', 'sync-outbox', 'class-pending-check']`), rechazando nombres desconocidos con `NotFoundError`.
   - Persistencia de estados de ejecución en `app.job_runs`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/gate-gat-06.test.ts`
- **Casos Probados:**
  - `TC-GAT-06-P`:
    - Cierre ordenado de jornada por horario, expiración de previews pendientes, desactivación de contextos y cálculo correcto de `NO_ENTRY` sin crear registros de aula.
    - Idempotencia estricta ante múltiples ejecuciones consecutivas de cierre.
    - Ejecución de cierre de jornada mediante job interno `runInternalJob("gate-closure")`.
  - `TC-GAT-06-N`:
    - Detección de caída general sin ingresos con esperados > 0: asignación de `qualityStatus = 'REQUIRES_REVIEW'`.
    - Detección de incidente operativo activo en el ámbito de la jornada: asignación de `qualityStatus = 'REQUIRES_REVIEW'`.
    - Rechazo de ejecución de jobs internos a usuarios sin rol administrativo (`ForbiddenError`).
    - Rechazo de trabajos no incluidos en el allowlist del sistema (`NotFoundError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 249
- **Pruebas nuevas:** 7
- **Total acumulado:** 256
- **Archivos de pruebas pasando:** 30 / 30 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/025_jobs_and_incidents_schema.sql` (Tablas `app.job_runs` y `app.operational_incidents`)
- `db/migrations/025_jobs_and_incidents_schema.down.sql` (Rollback de migración 025)
- `src/server/contracts/dtos/common.ts` (DTOs y esquemas de `Job`, `JobStatus`, `IncidentInput`)
- `src/server/contracts/dtos/gate.ts` (DTOs `GateRosterStatusItem` y `GateDayClosureSummary`)
- `src/server/gate/gate_service.ts` (Implementación de `closeGateDay`, `getGateExpectedWithStatus`, `createIncident`, `runInternalJob`)
- `tests/integration/gate-gat-06.test.ts` (Suite completa de integración de T-GAT-06)
- `control/evidencias/T-GAT-06.md` (Documento formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/control-ingreso-puerta-v3.md` (Tracking ODD: Bloque 06, T-GAT-06 completada, 6/7)

## 6. Verificación del cierre programado del 2026-11-29

Cada jornada usa la versión de horario que se fijó al abrirla. Al corte de Lima, el servidor rechaza nuevas fichas ordinarias. El proceso recupera jornadas en `CLOSING` y permite confirmar fichas anteriores al corte hasta su vencimiento. Persiste un solo cierre y su auditoría en la misma transacción. Los cierres automáticos se atribuyen al sistema y los incidentes quedan en revisión.

- `npm test -- tests/integration/gate-gat-06.test.ts` en PostgreSQL sintético aislado. RED con 4 casos nuevos fallando y 7 existentes pasando. La primera corrida tras implementar detectó una aserción que pedía `method` en la respuesta, campo que se conserva en la base. La corrida final con esa aserción corregida pasó 4 casos nuevos y 7 regresiones.
- `npm run typecheck` salió con código 0. La verificación independiente ODD devolvió `PASS` en autorización, alcance por colegio, concurrencia y auditoría.
- `npm run gate:closure:worker -- --once` cerró una jornada elegible del entorno sintético. La segunda ejecución encontró 0 y persistió 0 cierres nuevos.

El proceso persistente se activa con `npm run gate:closure:worker` según [el runbook](../../docs/18_despliegue_costos_y_operacion.md). El arranque comprobado corresponde al entorno sintético. El entorno operativo requiere iniciar el proceso junto al servidor.

## 7. Activación en la aplicación local del 2026-11-29

La base local contiene varios colegios. Se verificó el colegio de simulación por sus identificadores de prueba y se inició el proceso con `--school-id`, limitado a esa escuela. La primera ejecución encontró una jornada elegible y la cerró. La consulta de lectura posterior confirmó una jornada de hoy en `CLOSED` con auditoría `SCHEDULED`. El proceso seguía activo junto a la aplicación local.

El typecheck y la revisión independiente del alcance pasaron. Se comprobó que un identificador inválido rechaza el arranque y que `--help` describe la opción. En el despliegue se registra el mismo proceso como servicio persistente del servidor.
