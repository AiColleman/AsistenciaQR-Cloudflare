# Evidencia de Implementación: T-REP-04 (RF-REP-04)

## Datos de la Tarea
- **ID:** T-REP-04
- **Requisito:** RF-REP-04 (Exportación PDF y Privacidad de Descarga)
- **Operaciones:** `createExport` (soporte `format: 'PDF'`), `getExport`, `downloadExport` (descarga segura con validación de estado de procesamiento y revalidación de autorizaciones)
- **Contratos:** DTOs actualizados `CreateReportExportInputSchema` y `ReportExportReceiptSchema` con soporte enum `['CSV', 'PDF']` y estados de exportación (`src/server/contracts/dtos/report.ts`)
- **Módulos:**
  - `src/server/reports/pdf_export.ts` (generador de documentos PDF canónicos independientes, estructurados y legibles con metadatos, filtros y detalle de asistencia)
  - `src/server/reports/report_service.ts` (generación de PDF, persistencia en `app.exports`, control estricto de acceso por token, autorización por objeto, validación de estados PENDING/FAILED y expiración de 24h)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 11
- **Pruebas previas del bloque:** 31 pruebas (11 de `T-REP-01`, 9 de `T-REP-02`, 11 de `T-REP-03`)
- **Pruebas implementadas en esta tarea:** 9 pruebas (3 positivas `TC-REP-04-P`, 6 negativas `TC-REP-04-N`)
- **Total acumulado del Bloque 11 al cerrar T-REP-04:** 40 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (40/40 passing en suite continua)

## Comportamiento Implementado
1. **Documento PDF Legible, Estructurado e Independiente del CSV (S8):**
   - **Aceptación positiva:** «PDF legible declara filtros/fecha y funciona independientemente del CSV».
   - **Verificado:** El generador de PDF produce una estructura canónica PDF-1.4 estándar (`%PDF-1.4`, objetos de catálogo, árbol de páginas y stream de texto formateado con `%%EOF`).
   - El documento declara en su cabecera: Institución Educativa, Período analizado, Filtros de Ámbito aplicados (Sección, Alumno, Contexto), Fecha de Emisión exacta y Responsable/Autor institucional.
   - Detalle estructurado y desacoplado por alumno con fecha escolar, código, nombre completo, sección y resultados independientes de Puerta (estado, puntualidad) y Aula (presencia, puntualidad, justificación).
   - Manejo de casos límite: 0 registros de asistencia produce un documento PDF legible que declara los filtros aplicados y `Total registros: 0` sin fallar.
   - Opera con un generador específico (`src/server/reports/pdf_export.ts`) de forma 100% desacoplada e independiente del pipeline de CSV.

2. **Privacidad Estricta de Descarga y Protección ante Manipulación de URL o Job (S9, Invariante Crítico de Seguridad):**
   - **Negativo / fallo obligatorio:** «Job/URL ajena no permite descargar datos privados».
   - **Verificado:** Descarga protegida por token criptográfico de un solo uso o sesión temporal (`download_token`). Tokens alterados, inventados o manipulados son rechazados de inmediato con `NotFoundError`.
   - Autorización por objeto: Un docente o usuario ajeno que intercepte un token válido pero no sea el propietario de la exportación ni administrador es bloqueado con `ForbiddenError`.
   - Tutores solo pueden exportar sus secciones asignadas vigentes. Intentos de solicitar PDF de una sección ajena son rechazados con `ForbiddenError`.
   - Revalidación en tiempo de descarga: Si la asignación de tutoría de un docente es revocada (`REVOKED`) o expira entre la solicitud de la exportación y el momento de la descarga, el acceso es revocado de inmediato con `ForbiddenError`.
   - Control de tiempo de vida: Enlaces con más de 24 horas de antigüedad (`expires_at`) lanzan `ValidationError` («El enlace de descarga ha expirado»).
   - Validación de estados de procesamiento: Exportaciones con estado `PENDING` («en procesamiento») o `FAILED` («falló durante su procesamiento») son bloqueadas con `ValidationError`.
   - Consulta de metadatos mediante `getExport` rechaza consultas de cuentas no autorizadas con `ForbiddenError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/report-rep-04.test.ts`
- **Resultados:** 9 tests ejecutados, 9 exitosos (100% GREEN) en 2.91s sobre PostgreSQL 18.6 real:
  - `TC-REP-04-P-01`: Generar y descargar reporte PDF institucional completo (ADMIN, S8).
  - `TC-REP-04-P-02`: Tutor exporta en PDF únicamente su sección asignada (S8).
  - `TC-REP-04-P-03`: 0 resultados produce PDF legible declarando filtros y 0 registros sin error (S8).
  - `TC-REP-04-N-01`: Job o URL ajena con token manipulado no permite descargar datos privados (S9, invariante obligatorio).
  - `TC-REP-04-N-02`: Tutor intentando exportar PDF de sección ajena es rechazado con ForbiddenError.
  - `TC-REP-04-N-03`: Tutor con asignación revocada entre creación y descarga es bloqueado con ForbiddenError (S9).
  - `TC-REP-04-N-04`: Descargar PDF con enlace expirado (> 24h) lanza ValidationError.
  - `TC-REP-04-N-05`: Descarga de exportación con estado PENDING o FAILED lanza ValidationError.
  - `TC-REP-04-N-06`: Consulta de metadatos getExport de PDF por usuario ajeno lanza ForbiddenError.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.

## Archivos Afectados
- `src/server/contracts/dtos/report.ts` (adición de soporte `'PDF'` en esquemas `CreateReportExportInputSchema` y `ReportExportReceiptSchema`)
- `src/server/reports/pdf_export.ts` (módulo generador de PDF institucional canónico)
- `src/server/reports/report_service.ts` (soporte de formato PDF en `createExport`, mime type `application/pdf`, validación de estados PENDING/FAILED en `downloadExport`)
- `tests/integration/report-rep-04.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/reportes-indicadores-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-REP-04.md` (este documento de evidencia)
