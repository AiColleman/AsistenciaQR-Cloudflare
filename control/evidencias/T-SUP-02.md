# Evidencia de Implementación: T-SUP-02 (RF-SUP-02)

## Adaptación DEC-18 — 2026-11-06
- Una lista cerrada muestra `NOT_REGISTERED` para estudiantes sin presencia registrada y contabiliza esa situación por separado; durante la sesión permanecen `PENDING`. Puerta y resultados históricos explícitos se conservan.
- Prueba de comportamiento: antes del cambio la prueba enfocada devolvió `ABSENT` en lugar de `NOT_REGISTERED`; después el módulo `supervision-sup-02.test.ts` pasó 6/6 en PostgreSQL temporal aislado.
- Revisión independiente estática: sin bloqueos nuevos. Preexistían diferencias entre algunos estados históricos (`PENDING_REVIEW`/`EXEMPT`) y el DTO, y un posible solapamiento entre conteos de exención y presencia; no se reclasificaron esos datos.

## Datos de la Tarea
- **ID:** T-SUP-02
- **Requisito:** RF-SUP-02 (Supervisión del tutor)
- **Operaciones:** `getSectionSupervisionDetail`
- **Contratos:** DTOs `StudentDualControlSchema`, `StudentDualControl`, `SectionSupervisionDetailSchema`, `SectionSupervisionDetail` (`src/server/contracts/dtos/supervision.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Ciclo TDD Observado
1. **Fase RED:**
   - Se redactó la suite `tests/integration/supervision-sup-02.test.ts` con los escenarios de prueba positivos y negativos.
   - Se ejecutó Vitest y se observaron fallos reales de comportamiento:
     `TypeError: supervisionService.getSectionSupervisionDetail is not a function` en 4 pruebas.
2. **Fase GREEN:**
   - Se definieron los esquemas de doble control `StudentDualControlSchema` y detalle de sección `SectionSupervisionDetailSchema` en `src/server/contracts/dtos/supervision.ts`.
   - Se implementó `getSectionSupervisionDetail` en `src/server/supervision/supervision_service.ts`.
   - Se re-ejecutó Vitest obteniendo 6/6 pruebas pasando (100% GREEN) en 2.48s de ejecución de pruebas.

## Comportamiento Implementado
1. **Detalle de Supervisión de Sección (`getSectionSupervisionDetail`):**
   - Autorización estricta por objeto y rol:
     - `ADMIN`: acceso global a cualquier sección del colegio.
     - `TUTOR`: acceso acotado exclusivamente a la sección donde cuenta con una asignación activa (`role_type = 'TUTOR'`, `status = 'ACTIVE'`, vigencia de fechas).
     - Si el tutor intenta consultar una sección ajena, se rechaza inmediatamente con `ForbiddenError`.
   - Invariante normativo: **Tutor ve quién inició/cerró cada fecha sin editar puerta:**
     - Identifica con veracidad al docente que inició la sesión (`openedByName`, `openedAt`) y al que la cerró (`closedByName`, `closedAt`).
     - Detalla ambos controles por alumno de forma independiente:
       - Control de Puerta: si ingresó (`entered`), hora de observación, nombre del punto de acceso (`gatePointName`) y método.
       - Control de Aula: presencia (`presence`), puntualidad (`punctuality`), hora de registro, docente registrador (`recordedByName`) y exenciones/justificaciones.
     - Se verifica que el tutor no posee permisos de operador de puerta (`gate.scan`), por lo que cualquier intento de confirmar o modificar registros en `GateService` es rechazado con `ForbiddenError`.
   - Invariante negativo obligatorio: **Asignación revocada elimina acceso a secciones aunque sesión web siga abierta:**
     - La autorización consulta la tabla `app.section_staff_assignments` en cada petición.
     - Al revocar la asignación (`status = 'REVOKED'`), las siguientes consultas del tutor son rechazadas de inmediato con `ForbiddenError`.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/supervision-sup-02.test.ts`
- **Resultados:** 6 tests ejecutados, 6 exitosos (100% GREEN) en 4.63s sobre PostgreSQL 18.6 real:
  - `TC-SUP-02-P`: Tutor consulta ambos controles (puerta y aula) de su sección y ve quién inició y cerró la sesión.
  - `TC-SUP-02-P`: Tutor consulta panel general (`getSupervision`) y solo ve sus secciones asignadas.
  - `TC-SUP-02-N`: Invariante negativo obligatorio: Asignación revocada elimina acceso a secciones aunque sesión web siga abierta.
  - `TC-SUP-02-N`: Tutor intentando consultar una sección ajena es rechazado con `ForbiddenError`.
  - `TC-SUP-02-N`: Invariante normativo: Tutor ve quién inició/cerró sin poder editar registros de puerta.
  - `TC-SUP-02-N`: Rechaza consulta para sección inexistente con `NotFoundError`.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 y 0 errores.

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/supervision.ts`: Contratos `StudentDualControlSchema` y `SectionSupervisionDetailSchema`.
- `src/server/supervision/supervision_service.ts`: Implementación de `getSectionSupervisionDetail`.
- `tests/integration/supervision-sup-02.test.ts`: 6 pruebas de integración TDD.
- `odd/tasks/supervision-direccion-v3.md`: Trazabilidad ODD de `T-SUP-02` actualizada a DONE.
- `control/estado_implementacion.md`: Registro de estado de `T-SUP-02` actualizado a DONE.
