# Evidencia de Implementación: T-REP-02 (RF-REP-02)

## Datos de la Tarea
- **ID:** T-REP-02
- **Requisito:** RF-REP-02 (Reportes autorizados)
- **Operaciones:** `getReportSummary`, `getReportDetail` (reportes autorizados por ámbito y detalle paginado con snapshots)
- **Contratos:** DTOs `ReportDetailQuerySchema`, `SessionStaffSnapshotSchema`, `AttendanceDetailItemSchema`, `DailyHistoryPageSchema`, `StaffSnapshotItemSchema` (`src/server/contracts/dtos/report.ts`)
- **Módulos:**
  - `src/server/reports/report_service.ts` (implementación de `getReportDetail` y enriquecimiento de `getReportSummary` con snapshots de responsables)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 11
- **Pruebas previas del bloque:** 11 pruebas (de `T-REP-01`)
- **Pruebas implementadas en esta tarea:** 9 pruebas (4 positivas `TC-REP-02-P`, 5 negativas `TC-REP-02-N`)
- **Total acumulado del Bloque 11 al cerrar T-REP-02:** 20 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (20/20 passing en 5.88s)

## Comportamiento Implementado
1. **Aislamiento Estricto por Tutor e Invariante Crítico S4:**
   - **Aceptación positiva:** «Tutor obtiene reporte solo de secciones vigentes autorizadas».
   - **Verificado:** cuando un tutor de sección consulta `getReportSummary` o `getReportDetail` sin proveer explícitamente el parámetro `sectionId`, el backend acota automáticamente el universo de consulta exclusivamente a sus secciones vigentes asignadas (`app.section_staff_assignments`).
   - Los estudiantes, registros de asistencia y ausencias de otras secciones del colegio quedan completamente excluidos del reporte del tutor, garantizando confidencialidad institucional.

2. **Detalle de Asistencia Paginado con Snapshots de Responsables (`getReportDetail`):**
   - Implementada la operación `getReportDetail` conforme a `GET /reports/attendance` con resultado `DailyHistoryPage`.
   - Soporta filtros por período (`from`, `to`), sección y estudiante, junto con paginación basada en cursor (`cursor`, `limit`).
   - Cada elemento incluye información desacoplada e independiente de Puerta y Aula, método de registro (`QR`, `MANUAL`) y snapshot inmutable del personal que abrió y cerró la sesión (`openedBy`, `openedByName`, `closedBy`, `closedByName`).

3. **Invariantes Negativos de Fallo Obligatorio S5:**
   - **Negativo / fallo obligatorio:** «Filtro manipulado o sección ajena no expande alcance».
   - **Verificado:** si un tutor intenta enviar el `sectionId` de una sección a la que no está asignado o no tiene vigencia, la solicitud es rechazada de inmediato e intransigentemente con `ForbiddenError`.
   - **Verificado:** si un tutor intenta manipular el parámetro `studentId` enviando el identificador de un alumno matriculado en otra sección, la consulta es bloqueada con `ForbiddenError`.
   - **Verificado:** si la asignación de tutoría es revocada (`status = 'REVOKED'`) o expira por fecha (`valid_to < today`), el docente pierde de inmediato todo acceso a reportes y recibe `ForbiddenError`.
   - **Verificado:** docentes regulares sin rol de tutoría reciben `ForbiddenError` y parámetros de fecha inconsistentes (`from > to`) reciben `ValidationError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/report-rep-02.test.ts`
- **Resultados:** 9 tests ejecutados, 9 exitosos (100% GREEN) en 4.67s sobre PostgreSQL 18.6 real:
  - `TC-REP-02-P-01`: Invariante positivo: Tutor consulta getReportSummary sin filtro de sección y su alcance se acota solo a su sección asignada (S4).
  - `TC-REP-02-P-02`: Tutor consulta getReportDetail de su sección y obtiene desglose paginado con snapshots de responsables (S4).
  - `TC-REP-02-P-03`: Administrador consulta getReportDetail institucional y obtiene datos de todas las secciones.
  - `TC-REP-02-P-04`: Filtrado por estudiante específico dentro de sección autorizada retorna únicamente registros de ese estudiante.
  - `TC-REP-02-N-01`: Invariante negativo obligatorio: Tutor intentando consultar sección ajena es rechazado con ForbiddenError (S5).
  - `TC-REP-02-N-02`: Invariante negativo obligatorio: Filtro manipulado con studentId ajeno no expande alcance y lanza ForbiddenError (S5).
  - `TC-REP-02-N-03`: Tutor con asignación revocada pierde acceso inmediatamente y recibe ForbiddenError (S5).
  - `TC-REP-02-N-04`: Docente sin rol de tutor recibe ForbiddenError al consultar getReportDetail.
  - `TC-REP-02-N-05`: Parámetros de fecha con from > to lanzan ValidationError.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.
- **Regresión del Bloque 11:** 20/20 pruebas pasando (100% GREEN) en `report-rep-01.test.ts` y `report-rep-02.test.ts`.

## Archivos Afectados
- `src/server/contracts/dtos/report.ts` (esquemas de consulta detallada, snapshots y DailyHistoryPage)
- `src/server/reports/report_service.ts` (implementación de getReportDetail y staffSnapshots en getReportSummary)
- `tests/integration/report-rep-02.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/reportes-indicadores-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-REP-02.md` (este documento de evidencia)
