# Evidencia de Implementación: T-SUP-01 (RF-SUP-01)

## Adaptación DEC-18 — 2026-11-06
- El panel cuenta `notRegistered` en listas cerradas sin convertirlo en falta; el conteo usa la misma consulta que el estado de la sesión y conserva puerta y resultados históricos.
- RED: la prueba enfocada detectó que el resumen no incluía `notRegistered`. GREEN: `supervision-sup-01.test.ts`, 11/11 con PostgreSQL temporal aislado.
- Revisión independiente estática: sin defectos nuevos. Riesgo anterior: `PENDING_REVIEW` en listas cerradas no posee un conteo específico.

> **Actualización DEC-17, 2026-11-05:** las listas planificadas que crea supervisión ya no se vinculan a horarios anteriores de aula. Las sesiones ya existentes conservan sus referencias. En PostgreSQL temporal aislado se verificó que las listas nuevas quedan pendientes, sin horario de aula y sin faltas automáticas: la prueba nueva falló antes del cambio y pasó después. También pasó la regresión enfocada del panel de administrador; el resto del módulo no se ejecutó. Una revisión independiente de código no encontró bloqueos. No se hicieron pruebas de maqueta ni se usó la base de datos del proyecto.

## Datos de la Tarea
- **ID:** T-SUP-01
- **Requisito:** RF-SUP-01 (Panel general por contexto)
- **Operaciones:** `getSupervision`
- **Contratos:** DTOs `SupervisionFilterSchema`, `SupervisionFilter`, `SupervisionCountsSchema`, `SupervisionCounts`, `SupervisionSessionItemSchema`, `SupervisionSessionItem`, `SupervisionPageSchema`, `SupervisionPage` (`src/server/contracts/dtos/supervision.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Panel General de Supervisión (`getSupervision`):**
   - Validación rigurosa con esquemas Zod `.strict()` de filtros opcionales:
     - `schoolDay` (formato estricto `YYYY-MM-DD`).
     - `levelId`, `shiftId`, `sectionId` (UUIDs válidos).
     - `state` (`PLANNED`, `OPEN`, `CLOSING`, `CLOSED`).
     - `qualityStatus` (`NORMAL`, `INCOMPLETE`, `REQUIRES_REVIEW`, `REOPENED`).
     - `limit` (entre 1 y 100, default 50) y `cursor` determinista codificado en Base64.
   - Autorización por contexto:
     - `ADMIN`: acceso global a todas las secciones y niveles del colegio.
     - `TUTOR`: acceso restringido exclusivamente a sus secciones asignadas vigentes.
     - Roles ajenos (`GUARDIAN`, docentes no tutores, cuentas inactivas o inexistentes) son rechazados inmediatamente con `ForbiddenError`.
   - Materialización garantizada de sesiones esperadas:
     - Si una sección no ha iniciado sesión para la fecha escolar consultada, se materializa atómicamente en estado `PLANNED` con su padrón de matriculados activos, asegurando que «nadie inició sesión» se reporte explícitamente en el panel.
   - Cálculo en tiempo real de conteos y calidad:
     - `totalRoster`: total de alumnos matriculados en la sesión.
     - `present`: alumnos con asistencia activa `PRESENT`.
     - `absent`: alumnos con asistencia activa `ABSENT` (solo computados tras cierre formal de sesión).
     - `pending`: alumnos que aún no tienen asistencia registrada en sesiones no concluidas (`PLANNED` u `OPEN`).
     - `exempt`: alumnos con exención vigente en contexto `CLASS` o `ALL`.
     - `gateEntries`: total de alumnos de la sección con ingreso registrado por puerta en la fecha escolar.
     - `pendingCorrectionsCount`: total de solicitudes de corrección en estado `SUBMITTED` vinculadas a la sesión.

2. **Invariantes Críticos de Aceptación Normativa:**
   - **Aceptación positiva:** «ADMIN detecta pendientes y responsables reales.»
     - Verificado: `ADMIN` consulta el panel institucional y observa sesiones en curso identificando al responsable operativo real (`ownerId`, `ownerName`), cantidad de alumnos presentes, pendientes, exentos y registros en puerta; y secciones no iniciadas en estado `PLANNED` con `ownerId: null` y conteo de pendientes íntegro.
   - **Negativo / fallo obligatorio:** «Error de consulta no muestra cero ausentes como resultado válido.»
     - Verificado: Una sesión no concluida no enmascara la realidad ni reporta cero ausentes como resultado final de asistencia completada; se expone el estado explícito (`PLANNED` u `OPEN`) y los pendientes reales. Parámetros inválidos de formato, rango o cursor son rechazados con `ValidationError` sin retornar respuestas vacías engañosas.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/supervision-sup-01.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en ~5.5s sobre PostgreSQL 18.6 real:
  - `TC-SUP-01-P`: ADMIN consulta panel y detecta sesiones con sus estados, avance y responsables reales.
  - `TC-SUP-01-P`: Permite filtrar por nivel educativo (`levelId`), turno (`shiftId`) y sección (`sectionId`).
  - `TC-SUP-01-P`: Permite paginación determinista por cursor.
  - `TC-SUP-01-N`: Invariante negativo obligatorio: Sesión no concluida reporta pendientes reales y no asume cero ausentes como resultado válido.
  - `TC-SUP-01-N`: Rechaza consulta con formato de fecha escolar inválido con `ValidationError`.
  - `TC-SUP-01-N`: Rechaza límites de paginación inválidos con `ValidationError`.
  - `TC-SUP-01-N`: Rechaza cursor corrupto con `ValidationError`.
  - `TC-SUP-01-N`: Rechaza acceso de usuario con rol no autorizado (`GUARDIAN`) con `ForbiddenError`.
  - `TC-SUP-01-N`: Rechaza acceso de docente sin asignación de tutor con `ForbiddenError`.
  - `TC-SUP-01-N`: Rechaza acceso de cuenta inactiva o inexistente con `ForbiddenError`.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 sin errores.

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/supervision.ts`: Definición de DTOs normativos Zod `.strict()` para supervisión.
- `src/server/contracts/dtos/index.ts`: Re-exportación de contratos DTO de supervisión.
- `src/server/supervision/supervision_service.ts`: Implementación de `SupervisionService` y método `getSupervision`.
- `tests/integration/supervision-sup-01.test.ts`: 10 pruebas de integración verificadas.
- `odd/tasks/supervision-direccion-v3.md`: Trazabilidad ODD de `T-SUP-01` actualizada a DONE.
- `control/estado_implementacion.md`: Registro de estado de `T-SUP-01` actualizado a DONE.
