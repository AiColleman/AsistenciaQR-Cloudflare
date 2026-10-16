# Evidencia de Implementación: T-NF-03 (RNF-03)

## Datos de la Tarea
- **ID:** T-NF-03
- **Requisito:** RNF-03 (Rendimiento y capacidad)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `getPoolMetrics`, `calculatePercentiles`, `measureDeviceConditions`, `assertFullSchoolConcurrency`, `buildCapacityReport`, `runRealConcurrentLoadBenchmark`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/capacity.ts` (`CapacityProfileConfigSchema`, `WorkloadLatencyBreakdownSchema`, `PercentileMetricsSchema`, `PoolMetricsSchema`, `DeviceConditionsSchema`, `ConcurrencyCompositionSchema`, `CapacityReportSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de contratos de capacidad)
- **Módulos y Entidades:**
  - `src/server/operations/performance_service.ts` (servicio de evaluación de capacidad, métricas estadísticas de latencia, monitoreo de pool pg y simulación de carga concurrente mixta)
  - `tests/integration/performance-capacity-nf-03.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.academic_years`, `app.levels`, `app.shifts`, `app.grades`, `app.sections`, `app.students`, `app.enrollments`, `app.guardians`, `app.guardian_student_links`, `app.class_sessions`, `app.class_results`, `app.gate_entries`
- **Commit de código:** `0f3e35a`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 11 pruebas (5 de T-NF-01, 6 de T-NF-02)
- **Pruebas implementadas en esta tarea:** 6 pruebas (4 positivas `TC-RNF-03-P`, 2 negativas de fallo obligatorio `TC-RNF-03-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-03:** 17 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (6/6 passing en 5.42s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Perfil de capacidad institucional y reporte de percentiles (TC-RNF-03-P-01):**
   - Configuración normativa de un colegio de 800 estudiantes, 40 secciones sintéticas distribuidas en dos turnos reales (Primaria Mañana y Secundaria Tarde).
   - Generación de reporte formal con percentiles estadísticos calculados de forma determinista: p50, p95, p99, máximo y promedio por operación.
   - Cumplimiento de metas de diseño establecidas en docs/19:
     - Previsualización y confirmación de puerta: p95 ≤ 1000 ms, p99 ≤ 2500 ms.
     - Cierre de sesión de aula: p95 ≤ 2000 ms.
     - Error técnico en ensayo: 0% (umbral máximo permitido: 1.0%).
     - Cero duplicados y cero cierres parciales observados.

2. **Monitoreo y salud del pool de conexiones PostgreSQL (TC-RNF-03-P-02):**
   - Inspección directa de las métricas relacionales del pool (`pg.Pool`): conexiones totales, conexiones inactivas (`idle`), conexiones activas en uso y solicitudes de clientes en espera (`waitingClients`).
   - Verificación de estado de salud del pool (`poolHealthy: true` cuando `waitingClients === 0`), garantizando que la carga concurrente no sature ni agote el pool asignado.

3. **Desglose de condiciones de dispositivo y latencia de red (TC-RNF-03-P-03):**
   - Aplicación estricta del criterio de docs/19: *«Cámara/humano se miden aparte; no ocultar su tiempo bajo métrica de API»*.
   - El reporte desglosa de manera transparente el tiempo de escaneo/cámara física (`cameraScanDurationMs`), el tiempo de aproximación/presentación humana del carnet (`humanPresentationDurationMs`), la latencia de red (`networkLatencyMs`) y la latencia pura de la API (`apiRoundtripMs`), proporcionando el ciclo total observado en el punto de control sin enmascarar los factores físicos.

4. **Ejecución de carga concurrente mixta real (TC-RNF-03-P-04):**
   - Ejecución real contra PostgreSQL 18.6 de 68 solicitudes distribuidas entre 4 roles operando en paralelo:
     - 5 lectores de puerta concurrentes ejecutando ráfagas continuas de preview y confirmación.
     - Docentes de aula realizando consultas y registros de asistencia (*roll call*).
     - Docentes ejecutando cierres formales de sección con recuento de asistencias.
     - Familias consultando concurrentemente el estado de sus hijos en el portal.
   - Resultado: 0 errores técnicos (0%), p95 < 1000 ms en puerta, p95 < 2000 ms en cierre de aula y pool 100% saludable.

5. **Invariante Negativo Obligatorio (TC-RNF-03-N-01):**
   - *«No confundir cinco lectores de puerta con toda la concurrencia del colegio»* (docs/04, docs/11, docs/19, backlog/13).
   - `PerformanceService.assertFullSchoolConcurrency` rechaza de inmediato cualquier certificación de capacidad que intente evaluar exclusivamente a los 5 operadores de puerta ignorando la carga concurrente de docentes de aula (40 sesiones) y familias (100 consultas), arrojando un [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) explícito.

6. **Detección de no conformidad por degradación o error técnico (TC-RNF-03-N-02):**
   - El sistema detecta y marca `meetsDesignGoals: false` si la tasa de errores técnicos supera el 1% o si las latencias p95/p99 sobrepasan los umbrales de servicio, asegurando que fallos o lentitudes no pasen desapercibidos en los informes de capacidad.

## Trazabilidad y Archivos
- `src/server/contracts/dtos/capacity.ts`
- `src/server/contracts/dtos/index.ts`
- `src/server/operations/performance_service.ts`
- `tests/integration/performance-capacity-nf-03.test.ts`
- `control/estado_implementacion.md`
- `odd/tasks/calidad-no-funcionales-v3.md`

## Próxima Tarea Elegible
- `T-NF-04` — Accesibilidad y compatibilidad (`RNF-04`): Validar WCAG 2.2 AA aplicable, móvil/laptop, cámara y teclado.
