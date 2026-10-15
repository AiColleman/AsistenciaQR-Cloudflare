# Evidencia de Implementación: T-POR-02 (RF-POR-02)

## Datos de la Tarea
- **ID:** T-POR-02
- **Requisito:** RF-POR-02 (Resumen familiar separado)
- **Operaciones:** `getFamilySummary`
- **Contratos:** DTOs `FamilySummaryQuerySchema`, `PunctualitySummarySchema`, `ClassroomSummarySchema`, `GateSummarySchema`, `FamilySummarySchema` (`src/server/contracts/dtos/portal.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 10
- **Pruebas previas del bloque:** 9 pruebas (de `T-POR-01`)
- **Pruebas implementadas en esta tarea:** 8 pruebas (3 positivas `TC-POR-02-P`, 5 negativas `TC-POR-02-N`)
- **Total acumulado del Bloque 10 al cerrar T-POR-02:** 17 pruebas (100% Pass)
- **Tasa de éxito del bloque:** 100% (17/17 passing en 6.1s)

## Comportamiento Implementado
1. **Resumen Acumulado por Contexto (`getFamilySummary`):**
   - Validación rigurosa de parámetros de filtro mediante Zod (`startDate`, `endDate`, `academicYearId`). Si el formato no cumple `YYYY-MM-DD`, se rechaza con `ValidationError`.
   - Autorización estricta por objeto (`CURRENT_GUARDIAN_LINK`): si el actor es `GUARDIAN`, valida que exista vínculo formal activo y vigente con el `studentId` consultado. Intentar cambiar el ID a otro menor o consultar con vínculo revocado es rechazado inmediatamente con `ForbiddenError`.
   - Consulta institucional permitida para rol `ADMIN`.
   - Construcción del período: inicia desde la fecha formal de matrícula del alumno en el año lectivo (`enrollment.valid_from`) hasta hoy (o el rango acotado por filtros), sin inventar fechas de inicio.

2. **Cálculos Normativos Exactos (docs/07 Sección 4):**
   - **Bloque Aula:**
     - $P$ (presentes): sesiones concluidas con `presence = 'PRESENT'`.
     - $A$ (ausentes): sesiones concluidas con `presence = 'ABSENT'` desglosadas en $AJ$ (`absentJustified`, justificación aprobada) y $AU$ (`absentUnjustified`, justificación pendiente/rechazada/ninguna).
     - $X$ (exentos): sesiones con exención formal aprobada en `app.exemptions` o padrón de aula. No entran en el denominador de asistencia concluida.
     - $Q$ (pendientes): sesiones en curso o no cerradas (`PLANNED`, `OPEN`, `CLOSING`).
     - Tasa de asistencia sobre concluidos: $100 \times P / (P + A)$ redondeado a 2 decimales.
     - Cobertura sobre el universo: $100 \times (P + A) / (P + A + Q)$ redondeado a 2 decimales.
   - **Bloque Puerta:**
     - $E$ (ingresos): jornadas con ingreso registrado activo `ENTRY`.
     - $N$ (sin ingreso): jornadas lectivas concluidas del turno sin registro de ingreso.
     - $X$ (exentos): jornadas con exención formal aprobada en puerta.
     - $Q$ (pendientes): jornadas de puerta en curso o todavía abiertas.
     - Tasa de días con ingreso registrado: $100 \times E / (E + N)$ redondeado a 2 decimales.
   - **Puntualidad en ambos controles:**
     - $O$ (puntuales `ON_TIME`), $T$ (tardanzas `LATE`), $U$ (indeterminados `UNDETERMINED`).
     - Tasa de tardanza: $100 \times T / (T + O)$. `UNDETERMINED` jamás se presume puntual.
     - Denominador cero produce `null` (N/A) sin error ni división por cero.

3. **Invariantes Críticos de Protección:**
   - **Aceptación positiva:** «Desde matrícula hasta hoy los totales no duplican jornadas.»
     - Verificado: los dos controles no se suman como jornadas adicionales. El universo de días se evalúa limpiamente sin duplicación.
   - **Negativo / fallo obligatorio:** «Días futuros/no lectivos/exentos no inflan faltas.»
     - Verificado: fines de semana (sábados y domingos), días feriados y días futuros dentro del rango consultado no generan registros de sesión concluida ni se computan como ausencias o faltas del menor.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/portal-por-02.test.ts`
- **Resultados:** 8 tests ejecutados, 8 exitosos (100% GREEN) en 2.8s sobre PostgreSQL 18.6 real:
  - `TC-POR-02-P`: Aceptación positiva 1: Apoderado consulta resumen familiar y obtiene conteos y porcentajes exactos por contexto (Ejemplo normativo: Aula P=8, A=2 [1 justificada], X=1, Q=1 -> 80% asistencia, 90.91% cobertura, 25% tardanza; Puerta E=8, N=2, X=1, Q=1 -> 80% ingreso, 12.5% tardanza).
  - `TC-POR-02-P`: Aceptación positiva 2: Filtro por rango de fechas delimita el resumen exactamente al período solicitado.
  - `TC-POR-02-P`: Aceptación positiva 3: Si no hay sesiones concluidas en el período, retorna tasas null sin error ni división por cero.
  - `TC-POR-02-N`: Invariante negativo obligatorio 1: Días futuros, fines de semana y feriados NO inflan ausencias ni faltas.
  - `TC-POR-02-N`: Invariante negativo obligatorio 2: Exenciones formales no reducen el porcentaje de asistencia de resultados concluidos.
  - `TC-POR-02-N`: Invariante negativo obligatorio 3: Cambiar ID a un estudiante que no es hijo es rechazado con `ForbiddenError`.
  - `TC-POR-02-N`: Invariante negativo obligatorio 4: Vínculo familiar revocado elimina acceso al resumen con `ForbiddenError`.
  - `TC-POR-02-N`: Invariante negativo obligatorio 5: Parámetros de fecha con formato inválido son rechazados con `ValidationError`.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 sin errores.

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/portal.ts`: DTOs de resumen familiar (`FamilySummaryQuery`, `ClassroomSummary`, `GateSummary`, `FamilySummary`).
- `src/server/contracts/dtos/index.ts`: Re-exportación unificada sin ambigüedades.
- `src/server/families/family_portal_service.ts`: Implementación del método `getFamilySummary`.
- `tests/integration/portal-por-02.test.ts`: Suite de pruebas de integración con PostgreSQL real.
- `control/evidencias/T-POR-02.md`: Evidencia documental de la tarea.
- `odd/tasks/portal-familiar-v3.md`: Ficha técnica y trazabilidad ODD actualizada a 2/4 tareas completadas.
- `control/estado_implementacion.md`: Registro de tareas del proyecto actualizado a DONE.
