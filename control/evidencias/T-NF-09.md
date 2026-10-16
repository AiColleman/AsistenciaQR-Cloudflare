# Evidencia de Implementación: T-NF-09 (RNF-09)

## Datos de la Tarea
- **ID:** T-NF-09
- **Requisito:** RNF-09 (Costo y sostenibilidad)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `calculateCapacityForecast`, `validateProviderLimits`, `reviewPreLaunchSustainability`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/sustainability.ts` (`HostingTierSchema`, `ProviderLimitsSchema`, `ThresholdAlertLevelSchema`, `CapacityForecastSchema`, `OperationalCostBreakdownSchema`, `PostLaunchSustainingLeadSchema`, `PreLaunchSustainabilityReviewInputSchema`, `PreLaunchSustainabilityCertificationSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de esquemas de sostenibilidad y costos)
- **Módulos y Entidades:**
  - `src/server/operations/sustainability_service.ts` (servicio de proyección de capacidad anual para 800 alumnos, umbrales de saturación 70/85/95%, revisión pre-lanzamiento de costos, y salvaguarda de invariantes normativos)
  - `tests/integration/sustainability-costs-nf-09.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`
- **Commit de código:** `3fb747f`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 54 pruebas (T-NF-01 a T-NF-08)
- **Pruebas implementadas en esta tarea:** 9 pruebas (4 positivas `TC-RNF-09-P`, 5 negativas de fallo obligatorio `TC-RNF-09-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-09:** 63 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (9/9 passing en 739ms)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Proyección de capacidad anual para 800 alumnos en 2 turnos (TC-RNF-09-P-01):**
   - **Criterio de aceptación positivo obligatorio:** «Presupuesto y capacidad reales se revisan antes de lanzamiento».
   - Cálculo determinista de volumen para 800 alumnos × 200 días lectivos × 2 controles independientes (puerta y aula) = 320 000 registros/año (docs/18 §2).
   - Inclusión obligatoria del overhead de auditoría append-only, eventos de corrección e índices (~25%).
   - Modelado de consumo de archivos (800 fotos de credenciales de 100 KB ≈ 80 MB + 25% overhead de carnets/PDFs ≈ 100 MB).
   - Comparación frente a límites de Supabase Free Candidate (500 MB DB, 1 GB Storage), demostrando utilización estimada inicial segura dentro de cuotas (~24% DB, ~10% Storage).

2. **Detección de umbrales de saturación y alertas configurables (TC-RNF-09-P-02):**
   - Detección estructurada de umbrales en `70%` (`WARN_70`), `85%` (`WARN_85`), `95%` (`CRITICAL_95`) y `>=100%` (`EXCEEDED_100`).
   - Generación de advertencias preventivas sin purgar historial ni eliminar eventos de auditoría para esconder saturación.

3. **Revisión pre-lanzamiento exitosa de presupuesto y capacidad (TC-RNF-09-P-03):**
   - Desglose detallado de costos operativos mensuales/anuales (hosting, base de datos, almacenamiento, correo institucional de invitaciones/recuperación y dominio/SSL).
   - Asignación formal de responsable posterior institucional acreditado (no estudiante) con compromiso financiero aprobado por la entidad promotora (docs/20 DP-07, DP-10).

4. **Transparencia de SLA y advertencias operativas (TC-RNF-09-P-04):**
   - En Free Candidate, declaración explícita de ausencia de SLA contratado formal, supeditando disponibilidad a mejor esfuerzo y ventanas escolares acordadas (docs/20 DP-09).
   - Documentación de advertencia sobre pausa por inactividad del proveedor para prever estrategias de mantenimiento activo.

5. **Invariante Negativo Obligatorio: Rechazo de declarar ilimitado un plan gratuito (TC-RNF-09-N-01):**
   - *«Plan gratuito no se declara ilimitado ni SLA contratado»* (docs/18 §2, backlog/13).
   - `SustainabilityService.validateProviderLimits` rechaza con [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) cualquier configuración de Free Tier que declare `isUnlimited: true`.

6. **Invariante Negativo Obligatorio: Rechazo de declarar SLA contratado en un plan gratuito (TC-RNF-09-N-02):**
   - *«Plan gratuito no se declara ilimitado ni SLA contratado»* (docs/18 §2, backlog/13).
   - Intento de marcar `hasContractedSla: true` en Free Candidate es bloqueado inmediatamente con [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

7. **Invariante Negativo Obligatorio: Rechazo de dependencia de cuenta personal de estudiante (TC-RNF-09-N-03):**
   - *«No dejar el sistema dependiente de una cuenta personal del estudiante sin acuerdo de transferencia»* (docs/18 §6, docs/20 DP-10).
   - Se rechaza la certificación de lanzamiento si el responsable de soporte o facturación es una cuenta personal de estudiante (`isPersonalStudentAccount: true`).

8. **Invariante Negativo Obligatorio: Rechazo de lanzamiento sin compromiso financiero formal aprobado (TC-RNF-09-N-04):**
   - Lanzamientos con `financialCommitmentApproved: false` son rechazados de forma tajante (docs/20 DP-07).

9. **Invariante Negativo Obligatorio: Rechazo de repartir cuentas para eludir cuotas (TC-RNF-09-N-05):**
   - *«No repartir cuentas para eludir cuotas»* (docs/18 §2).
   - Bloqueo categórico ante cualquier intento de dividir cuentas para burlar límites del proveedor (`splitAccountsAttempted: true`).
