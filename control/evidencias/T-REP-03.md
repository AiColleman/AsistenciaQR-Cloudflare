# Evidencia de Implementación: T-REP-03 (RF-REP-03)

## Datos de la Tarea
- **ID:** T-REP-03
- **Requisito:** RF-REP-03 (Exportación CSV)
- **Operaciones:** `createExport`, `getExport`, `downloadExport` (generación de exportación privada CSV, consulta de metadatos y descarga autorizada con revalidación)
- **Contratos:** DTOs `CreateReportExportInputSchema`, `ReportExportReceiptSchema`, `DownloadReportExportResultSchema` (`src/server/contracts/dtos/report.ts`)
- **Módulos:**
  - `src/server/reports/csv_export.ts` (generador de CSV con BOM UTF-8 y sanitizador estricto de celdas contra inyección de fórmulas)
  - `src/server/reports/report_service.ts` (implementación de operaciones `createExport`, `getExport`, `downloadExport` con revalidación de vigencia y autorización por objeto)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 11
- **Pruebas previas del bloque:** 20 pruebas (11 de `T-REP-01`, 9 de `T-REP-02`)
- **Pruebas implementadas en esta tarea:** 11 pruebas (4 positivas `TC-REP-03-P`, 7 negativas `TC-REP-03-N`)
- **Total acumulado del Bloque 11 al cerrar T-REP-03:** 31 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (31/31 passing en 4.89s)

## Comportamiento Implementado
1. **Preservación Fiel de Caracteres, Datos y Contexto Seleccionado (S6):**
   - **Aceptación positiva:** «CSV conserva caracteres, datos y contexto seleccionado».
   - **Verificado:** El archivo CSV generado incluye encabezados declarativos de metadatos (`# REPORTE DE ASISTENCIA ESCOLAR`, Institución, Período, Filtros aplicados de sección, estudiante y contexto, y autor/fecha de generación).
   - Generación con BOM UTF-8 (`\uFEFF`) al inicio del archivo para garantizar visualización nativa e impecable de caracteres en español (tildes `á, é, í, ó, ú`, virgulillas `ñ, Ñ`, símbolos ordinales `1°`, signos `¿, ¡`) en Microsoft Excel, LibreOffice Calc y Google Sheets.
   - Columnas exhaustivas y desacopladas: Fecha, Código Alumno, Apellidos, Nombres, Estudiante, Sección, Puerta Estado, Puerta Puntualidad, Puerta Registro, Aula Presencia, Aula Puntualidad, Aula Justificación, Aula Registro, Modalidad Aula, Apertura Sesión Por, Cierre Sesión Por.
   - Si no hay registros (0 resultados), se produce un archivo CSV limpio con metadatos y encabezados de columna sin fallar ni generar resúmenes engañosos.

2. **Neutralización Inflexible de Inyección de Fórmulas CSV (S7, Invariante Crítico de Seguridad):**
   - **Negativo / fallo obligatorio:** «Celda con fórmula no se exporta como instrucción ejecutable».
   - **Verificado:** Ante cualquier dato, código de alumno, nombre, apellido, observación o texto que inicie con `=, +, -, @, \t, \r` (incluso precedido por espacios en blanco), la función `sanitizeCsvCell` antepone una comilla simple `'` que fuerza a los motores de hojas de cálculo a interpretarlo como texto literal, neutralizando intentos de RCE/DDE como `=cmd|' /C calc'!A0` o inyección de fórmulas `+SUM(...)`, `-1337`, `@AVERAGE(...)`.
   - Celdas con comas, comillas dobles, saltos de línea o comillas simples se escapan y encapsulan con comillas dobles conforme al estándar RFC 4180.

3. **Autorización Estricta por Objeto y Revalidación al Descargar (`createExport`, `getExport`, `downloadExport`):**
   - Ámbito institucional (`ADMIN_OR_TUTOR_SCOPE`): Administradores pueden exportar el universo completo o filtrado. Tutores solo pueden exportar sus secciones asignadas vigentes.
   - Manipulación de sección ajena o estudiante no asignado en la creación es rechazada de inmediato con `ForbiddenError`.
   - Descarga temporal protegida con token criptográfico seguro de 24 bytes (`download_token`), URL corta y vencimiento de 24 horas (`expires_at`). Descarga tras expiración lanza `ValidationError`.
   - Revalidación estricta de asignación: Si la tutoría del docente es revocada o expira entre el momento de la creación del archivo y su descarga, el acceso es bloqueado con `ForbiddenError`.
   - Tokens inexistentes o manipulados son rechazados con `NotFoundError`.
   - Acceso no autorizado a metadatos mediante `getExport` por cuentas ajenas es rechazado con `ForbiddenError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/report-rep-03.test.ts`
- **Resultados:** 11 tests ejecutados, 11 exitosos (100% GREEN) en 3.19s sobre PostgreSQL 18.6 real:
  - `TC-REP-03-P-01`: Generar y descargar exportación CSV institucional completa (ADMIN, S6).
  - `TC-REP-03-P-02`: Tutor exporta únicamente su sección asignada en CSV (S6).
  - `TC-REP-03-N-01`: Neutralización estricta de inyección de fórmulas CSV (S7, invariante de seguridad).
  - `TC-REP-03-N-02`: Tutor intentando exportar sección ajena es rechazado con ForbiddenError (S5).
  - `TC-REP-03-N-03`: Tutor intentando exportar alumno de sección ajena es rechazado con ForbiddenError (S5).
  - `TC-REP-03-N-04`: Descargar con token inexistente lanza NotFoundError.
  - `TC-REP-03-N-05`: Descargar con enlace expirado (> 24h) lanza ValidationError.
  - `TC-REP-03-N-06`: Tutor con asignación revocada entre creación y descarga es bloqueado con ForbiddenError.
  - `TC-REP-03-P-03`: Consulta de metadatos de exportación con getExport.
  - `TC-REP-03-N-07`: Usuario ajeno intentando consultar o descargar exportación recibe ForbiddenError.
  - `TC-REP-03-P-04`: 0 resultados produce CSV con encabezados y contexto preservado sin error.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.
- **Regresión total del Bloque 11:** 31/31 pruebas pasando (100% GREEN) en 4.89s.

## Archivos Afectados
- `src/server/contracts/dtos/report.ts` (esquemas `CreateReportExportInputSchema`, `ReportExportReceiptSchema`, `DownloadReportExportResultSchema` y campos `givenNames`, `familyNames`)
- `src/server/reports/csv_export.ts` (módulo de serialización y sanitización CSV)
- `src/server/reports/report_service.ts` (implementación de operaciones `createExport`, `getExport`, `downloadExport` y refactorización de `queryAttendanceDetailRecords`)
- `tests/integration/report-rep-03.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/reportes-indicadores-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-REP-03.md` (este documento de evidencia)
