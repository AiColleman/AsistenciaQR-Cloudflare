# Evidencia de Implementación: T-POR-04 (RF-POR-04)

## Datos de la Tarea
- **ID:** T-POR-04
- **Requisito:** RF-POR-04 (Historial y constancia familiar)
- **Operaciones:** `getFamilyHistory`, `createExport`, `downloadExport`
- **Contratos:** DTOs `FamilyHistoryQuerySchema`, `FamilyHistoryItemSchema`, `FamilyHistoryPageSchema`, `CreateExportInputSchema`, `ExportReceiptSchema`, `DownloadExportResultSchema` (`src/server/contracts/dtos/portal.ts`)
- **Migración de Base de Datos:** `038_exports_schema.sql` (tabla `app.exports`)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 10
- **Pruebas previas del bloque:** 28 pruebas (9 de `T-POR-01` + 8 de `T-POR-02` + 11 de `T-POR-03`)
- **Pruebas implementadas en esta tarea:** 9 pruebas (4 positivas `TC-POR-04-P`, 5 negativas `TC-POR-04-N`)
- **Total acumulado del Bloque 10 al cerrar T-POR-04:** 37 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (37/37 passing en 6.73s)

## Comportamiento Implementado
1. **Historial Paginado Limpio (`getFamilyHistory`):**
   - Autorización estricta por objeto (`CURRENT_GUARDIAN_LINK`): si el actor es `GUARDIAN`, valida que exista vínculo formal activo y vigente con el estudiante (`guardian_students`). Si el vínculo fue revocado o expiró, rechaza inmediatamente con `ForbiddenError`. Administradores institucionales (`ADMIN`) autorizados para auditoría escolar.
   - Paginación robusta mediante `limit` y `offset`, orden cronológico descendente (`school_day DESC`).
   - Retorna registros con independencia estricta de controles de Puerta (`gate`) y Aula (`classroom`), con horas legibles, estado de justificación, motivos de exención formal y versión de cierre.

2. **Invariante Crítico Positivo (S11 - Historial de Sección):**
   - **Aceptación positiva:** «Cambio de sección conserva información histórica correcta.»
   - **Verificado:** cuando un estudiante es transferido de sección (por ejemplo, de 1A a 1B mediante actualización de `enrolled_to` en su matrícula original y creación de nueva matrícula vigente), los registros históricos de fechas previas al traslado retienen exactamente la sección original en la que fueron evaluados, mientras que las fechas posteriores reflejan la nueva sección.

3. **Generación y Descarga de Constancia Individual (`createExport` / `downloadExport`):**
   - Permite al apoderado solicitar una constancia individual oficial en formato PDF o CSV (`STUDENT_ATTENDANCE_RECORD`).
   - Genera registro en `app.exports` con `download_token` criptográficamente seguro (`crypto.randomBytes(32)`), estado `READY` y fecha de expiración configurable (`expires_at`, 24 horas por defecto).
   - Retorna recibo con `export_id`, `download_token`, `expires_at`, `file_name` y `mime_type`.

4. **Invariante Crítico Negativo (S12 - Re-validación Activa en Descarga):**
   - **Negativo / fallo obligatorio:** «Vínculo revocado bloquea nueva descarga aunque export esté preparado.»
   - **Verificado:** aunque un export haya sido preparado con éxito previamente y cuente con un `download_token` emitido y no expirado, el método `downloadExport` re-valida activamente el vínculo apoderado-estudiante (`CURRENT_GUARDIAN_LINK`) en el instante exacto de la petición de descarga.
   - Si el vínculo familiar fue revocado administrativamente con posterioridad a la creación del export, la descarga se bloquea de forma inmediata e intransigente con `ForbiddenError`.
   - Adicionalmente, tokens expirados son rechazados con `ValidationError` y tokens inválidos o inexistentes con `NotFoundError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/portal-por-04.test.ts`
- **Resultados:** 9 tests ejecutados, 9 exitosos (100% GREEN) en 3.30s sobre PostgreSQL 18.6 real:
  - `TC-POR-04-P-01`: Apoderado consulta historial paginado con filtros y obtiene registros limpios.
  - `TC-POR-04-P-02`: Invariante positivo: Cambio de sección conserva información histórica correcta (S11).
  - `TC-POR-04-P-03`: Historial expone ambos controles independientes con puntualidad y estados de cierre.
  - `TC-POR-04-P-04`: Generación y descarga autorizada de constancia individual propia (`createExport`/`downloadExport`).
  - `TC-POR-04-N-01`: Invariante negativo obligatorio: Vínculo revocado bloquea nueva descarga aunque export esté preparado (S12).
  - `TC-POR-04-N-02`: Intentar consultar historial o exportar de estudiante ajeno con ID manipulado lanza `ForbiddenError`.
  - `TC-POR-04-N-03`: Descargar export con token expirado lanza `ValidationError`.
  - `TC-POR-04-N-04`: Descargar export inexistente lanza `NotFoundError`.
  - `TC-POR-04-N-05`: Usuario docente o cuenta inactiva es rechazado con `ForbiddenError`.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.
- **Suite completa del Bloque 10:** 37/37 pruebas pasando (100% GREEN) en `portal-por-01`, `portal-por-02`, `portal-por-03` y `portal-por-04` en 6.73s.

## Archivos Afectados
- `db/migrations/038_exports_schema.sql` (migración de tabla `app.exports`)
- `db/migrations/038_exports_schema.down.sql` (rollback de migración 038)
- `src/server/contracts/dtos/portal.ts` (DTOs y esquemas de historial y exportación)
- `src/server/families/family_portal_service.ts` (implementación de `getFamilyHistory`, `createExport`, `downloadExport`)
- `tests/integration/portal-por-04.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/portal-familiar-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-POR-04.md` (este documento de evidencia)
