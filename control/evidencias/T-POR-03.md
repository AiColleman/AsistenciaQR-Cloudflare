# Evidencia de Implementación: T-POR-03 (RF-POR-03)

## Datos de la Tarea
- **ID:** T-POR-03
- **Requisito:** RF-POR-03 (Calendario familiar)
- **Operaciones:** `getFamilyCalendar`
- **Contratos:** DTOs `FamilyCalendarQuerySchema`, `FamilyCalendarDaySchema`, `CalendarGateDayIndicatorSchema`, `CalendarClassroomDayIndicatorSchema`, `CalendarLegendItemSchema`, `DEFAULT_CALENDAR_LEGEND`, `FamilyCalendarSchema` (`src/server/contracts/dtos/portal.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 10
- **Pruebas previas del bloque:** 17 pruebas (9 de `T-POR-01` + 8 de `T-POR-02`)
- **Pruebas implementadas en esta tarea:** 11 pruebas (6 positivas `TC-POR-03-P`, 5 negativas `TC-POR-03-N`)
- **Total acumulado del Bloque 10 al cerrar T-POR-03:** 28 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (28/28 passing en 5.66s)

## Comportamiento Implementado
1. **Calendario Doble Accesible (`getFamilyCalendar`):**
   - Validación de filtros de consulta por mes (`month: 'YYYY-MM'`) o por rango (`startDate`, `endDate`). Si no se proveen, toma por defecto el mes escolar de la fecha actual calculada en el servidor.
   - Autorización estricta por objeto (`CURRENT_GUARDIAN_LINK`): si el actor es `GUARDIAN`, valida que exista vínculo formal activo y vigente con el estudiante. Intentar acceder a un estudiante ajeno lanzando un ID manipulado es rechazado inmediatamente con `ForbiddenError`. Consulta institucional disponible para administradores (`ADMIN`).
   - Retorna array de días `days` dentro del rango con información separada e independiente para el control de Puerta (`gate`) y el control de Aula (`classroom`).

2. **Independencia Estricta de Estados por Día:**
   - **Puerta:** reporta de forma independiente `ENTRY` (con `ON_TIME` o `LATE`, hora de registro, icono y etiqueta descriptiva), `NO_ENTRY` (jornada cerrada sin ingreso), `EXEMPT` (exención médica/institucional aprobada en puerta), `PENDING` (jornada abierta o en consolidación) o `NOT_APPLICABLE` (día no lectivo, fin de semana o anterior a la matrícula).
   - **Aula:** reporta `PRESENT` (con puntualidad independiente de puerta), `ABSENT` (con desglose de justificación `JUSTIFIED` o `NONE`), `EXEMPT` (exención formal en aula), `PENDING` (sesión en curso, no iniciada o inconclusa) o `NOT_APPLICABLE` (día no lectivo).

3. **Invariantes Críticos y Accesibilidad (WCAG):**
   - **Aceptación positiva:** «Un día muestra ingreso y aula con su estado independiente.»
     - Verificado: cada fecha expone los dos estados de forma desacoplada; por ejemplo, un alumno puede tener ingreso puntual en puerta y presencia con tardanza en aula, o sin ingreso en puerta y falta justificada en aula.
   - **Negativo / fallo obligatorio:** «No usa solo color ni convierte datos faltantes en ausencia.»
     - Verificado: todo estado incluye etiqueta de texto descriptivo e iconografía unívoca (`label` e `icon`), eliminando la dependencia exclusiva de códigos de color cromáticos.
     - Verificado: días escolares sin sesión registrada en aula o con sesiones abiertas (`OPEN`) se reportan como `PENDING`, jamás como faltas o ausencias ficticias.
     - Verificado: fines de semana (sábado/domingo), feriados y días futuros se identifican adecuadamente sin generar faltas ni inflar ausencias.
   - **Leyenda Textual e Iconográfica Completa:**
     - El contrato incluye `legend` con 13 elementos descriptivos categorizados por contexto (`GATE`, `CLASS`, `GENERAL`), garantizando cumplimiento de accesibilidad y experiencia clara para las familias.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/portal-por-03.test.ts`
- **Resultados:** 11 tests ejecutados, 11 exitosos (100% GREEN) en 3.55s sobre PostgreSQL 18.6 real:
  - `TC-POR-03-P-01`: Un día muestra ingreso y aula con su estado independiente y puntualidad correcta.
  - `TC-POR-03-P-02`: Muestra independencia de tardanzas entre puerta y aula.
  - `TC-POR-03-P-03`: Muestra sin ingreso en puerta y falta justificada en aula con detalle accesible.
  - `TC-POR-03-P-04`: Muestra exención formal en ambos controles sin inflar faltas.
  - `TC-POR-03-P-05`: Jornada en curso muestra PENDING y jamás ausencia prematura.
  - `TC-POR-03-P-06`: Retorna leyenda accesible completa con textos descriptivos e iconografía.
  - `TC-POR-03-N-01`: Día escolar sin sesión registrada reporta PENDING y no convierte datos faltantes en ausencia.
  - `TC-POR-03-N-02`: Fines de semana y días futuros se identifican sin generar faltas.
  - `TC-POR-03-N-03`: Intentar consultar estudiante ajeno con ID cambiado lanza `ForbiddenError`.
  - `TC-POR-03-N-04`: Consultar con estudiante inexistente lanza `NotFoundError`.
  - `TC-POR-03-N-05`: Consultar con cuenta no autorizada o docente sin rol familiar lanza `ForbiddenError`.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores.
- **Regresión del Bloque 10:** 28/28 pruebas pasando (100% GREEN) en `portal-por-01`, `portal-por-02` y `portal-por-03`.

## Archivos Afectados
- `src/server/contracts/dtos/portal.ts` (esquemas y DTOs de calendario y leyenda accesible)
- `src/server/families/family_portal_service.ts` (implementación de `getFamilyCalendar`)
- `tests/integration/portal-por-03.test.ts` (suite de pruebas de integración TDD)
- `odd/tasks/portal-familiar-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-POR-03.md` (este documento de evidencia)
