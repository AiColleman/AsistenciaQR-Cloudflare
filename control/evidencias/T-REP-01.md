# Evidencia de Implementación: T-REP-01 (RF-REP-01)

## Datos de la Tarea
- **ID:** T-REP-01
- **Requisito:** RF-REP-01 (Cálculo de indicadores)
- **Operaciones:** `getReportSummary` (cálculo de indicadores y resumen institucional)
- **Contratos:** DTOs `ReportSummaryQuerySchema`, `PunctualityIndicatorsSchema`, `ClassroomAttendanceIndicatorsSchema`, `GateAttendanceIndicatorsSchema`, `ReportMethodologySchema`, `SummaryPageSchema` (`src/server/contracts/dtos/report.ts`)
- **Módulos:**
  - `src/server/reports/indicators.ts` (funciones puras de cálculo matemático e indicadores normativos)
  - `src/server/reports/report_service.ts` (servicio de consulta institucional, agregación y autorización)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 11
- **Pruebas previas del bloque:** 0 pruebas (primera tarea de Bloque 11)
- **Pruebas implementadas en esta tarea:** 11 pruebas (5 positivas `TC-REP-01-P`, 6 negativas `TC-REP-01-N`)
- **Total acumulado del Bloque 11 al cerrar T-REP-01:** 11 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (11/11 passing en 3.32s)

## Comportamiento Implementado
1. **Fórmulas Normativas de Aula e Invariante Crítico S1:**
   - **Aceptación positiva:** «P=8,A=2,Q=1,X=1 produce 80 % y cobertura 90.91 %».
   - **Verificado:** sobre universo evaluable con $P=8$ (presentes), $A=2$ (ausentes: 1 justificada, 1 injustificada), $Q=1$ (sesión abierta/pendiente) y $X=1$ (exento formal):
     - Total concluidos: $P + A = 8 + 2 = 10$.
     - Tasa de asistencia sobre concluidos: $100 \times \frac{P}{P + A} = 100 \times \frac{8}{10} = 80.00\%$.
     - Total evaluable para cobertura: $P + A + Q = 8 + 2 + 1 = 11$.
     - Tasa de cobertura: $100 \times \frac{P + A}{P + A + Q} = 100 \times \frac{10}{11} = 90.91\%$.
     - Los exentos ($X$) no ingresan en denominadores de tasas.

2. **Invariantes Negativos de Fallo Obligatorio S2:**
   - **Negativo / fallo obligatorio:** «Denominador cero muestra N/A; justificada no se descuenta silenciosamente».
   - **Verificado:** cuando no existen sesiones o registros concluidos ($P+A=0$, o $E+N=0$, o $T+O=0$), las tasas retornan `null` (presentado como N/A en contratos API), previniendo divisiones por cero o tasas engañosas.
   - **Verificado:** las faltas justificadas permanecen dentro del total de ausencias ($A$) desglosadas; jamás se descuentan silenciosamente del denominador ni inflan artificialmente el porcentaje de asistencia a un 90%.

3. **Puntualidad con Indeterminados S3:**
   - Para $O=5$ (puntuales), $T=1$ (tardíos) y $U=2$ (indeterminados/sin clasificar), la tasa de tardanza se calcula estrictamente sobre los clasificables: $100 \times \frac{T}{T + O} = 100 \times \frac{1}{6} = 16.67\%$.
   - $U=2$ se expone explícitamente en el desglose y jamás se computa o suma como puntual.

4. **Operación `getReportSummary` y Autorización Institucional:**
   - Implementada en `ReportService.getReportSummary`.
   - Soporta filtros por período (`from`, `to`), contexto (`CLASSROOM`, `GATE`, `BOTH`), sección y estudiante.
   - Autorización estricta por ámbito (`ADMIN_OR_TUTOR_SCOPE`):
     - `ADMIN`: consulta el consolidado de toda la institución o secciones específicas.
     - `TEACHER` con asignación de tutor: restringido exclusivamente a sus secciones vigentes asignadas (`section_staff_assignments`).
     - Docente sin asignación de tutor o intentando consultar secciones ajenas es rechazado inmediatamente con `ForbiddenError`.
   - Incluye metadatos metodológicos inmutables (`DEFAULT_REPORT_METHODOLOGY`) para auditoría y transparencia.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/report-rep-01.test.ts`
- **Resultados:** 11 tests ejecutados, 11 exitosos (100% GREEN) en 3.32s sobre PostgreSQL 18.6 real:
  - `TC-REP-01-P-01`: Invariante normativo exacto de aula: P=8, A=2 (1 justificada), Q=1, X=1 produce 80% asistencia y 90.91% cobertura (S1).
  - `TC-REP-01-P-02`: Invariante normativo de puerta: E=10, N=2, Q=1, X=1 produce 83.33% días con ingreso registrado.
  - `TC-REP-01-P-03`: Puntualidad con registros indeterminados: O=5, T=1, U=2 produce 16.67% de tardanza sobre clasificables (S3).
  - `TC-REP-01-P-04`: Consulta getReportSummary con PostgreSQL real calcula indicadores institucionales exactos.
  - `TC-REP-01-P-05`: Tutor de sección consulta getReportSummary de su sección y obtiene indicadores autorizados.
  - `TC-REP-01-N-01`: Invariante negativo obligatorio: Denominador cero muestra null (N/A) sin división por cero (S2).
  - `TC-REP-01-N-02`: Invariante negativo obligatorio: Falta justificada NO se descuenta silenciosamente ni infla asistencia (S2).
  - `TC-REP-01-N-03`: Días de fin de semana o feriados no inflan ausencias ni generan registros falsos.
  - `TC-REP-01-N-04`: Docente sin rol de tutor recibe ForbiddenError al consultar reportes.
  - `TC-REP-01-N-05`: Tutor intentando consultar una sección ajena recibe ForbiddenError.
  - `TC-REP-01-N-06`: Rango de fechas con from > to es rechazado con ValidationError.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.

## Archivos Afectados
- `src/server/contracts/dtos/report.ts` (esquemas Zod y contratos de reporte e indicadores)
- `src/server/contracts/dtos/index.ts` (re-export de dtos de reportes)
- `src/server/reports/indicators.ts` (funciones puras matemáticas y fórmulas normativas)
- `src/server/reports/report_service.ts` (servicio de reportes institucionales y autorización por ámbito)
- `tests/integration/report-rep-01.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/reportes-indicadores-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-REP-01.md` (este documento de evidencia)
