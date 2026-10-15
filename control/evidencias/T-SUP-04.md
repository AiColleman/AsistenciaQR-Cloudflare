# Evidencia de Implementación: T-SUP-04 (RF-SUP-04)

## Datos de la Tarea
- **ID:** T-SUP-04
- **Requisito:** RF-SUP-04 (Gestión de discrepancias)
- **Operaciones:** `updateDiscrepancy`
- **Contratos:** DTOs `UpdateDiscrepancyInputSchema`, `UpdateDiscrepancyInput` (`src/server/contracts/dtos/supervision.ts`)
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Métricas de Prueba TDD
1. **Pruebas previas del bloque:** 23 pruebas (T-SUP-01: 10, T-SUP-02: 6, T-SUP-03: 7)
2. **Pruebas nuevas de la tarea:** 10 pruebas
3. **Total acumulado del bloque:** 33 pruebas
4. **Resultados:** 10/10 pasando (100% Pass) en 8.09s

## Ciclo TDD Observado
1. **Fase RED:**
   - Se redactó la suite `tests/integration/supervision-sup-04.test.ts` con 3 escenarios positivos (`TC-SUP-04-P`) y 7 negativos obligatorios (`TC-SUP-04-N`).
   - Se ejecutó Vitest y se observaron fallos reales iniciales:
     `TypeError: supervisionService.updateDiscrepancy is not a function` en las pruebas.
2. **Fase GREEN:**
   - Se definieron los contratos y esquemas Zod `UpdateDiscrepancyInputSchema` en `src/server/contracts/dtos/supervision.ts`.
   - Se implementó el método `updateDiscrepancy` en `src/server/supervision/supervision_service.ts` con:
     - Control de concurrencia optimista (`expectedVersion`).
     - Invariante normativo: prohibición estricta de re-modificar discrepancias en estado terminal (`RESOLVED` o `DISMISSED`) con `ConflictError`.
     - Invariante normativo: motivo obligatorio (`reason`) para resolver o descartar con `ValidationError`.
     - Validación de cuenta asignada (`assignedTo`) y validación de corrección referenciada (`correctionId`) verificando coincidencia de estudiante y colegio.
     - Autorización por objeto: `ADMIN` global y `TUTOR` con asignación activa vigente sobre la sección de la discrepancia.
     - Invariante normativo de aislamiento: cerrar la discrepancia no altera ni inventa asistencias de aula (`app.class_results`) ni entradas de puerta (`app.gate_entries`).
   - Se re-ejecutó Vitest observando 10/10 pruebas pasando (100% GREEN) en 8.09s de ejecución sobre PostgreSQL 18.6 real.
   - Se ejecutó `npx tsc --noEmit` confirmando 0 errores de compilación TypeScript.

## Comportamiento Implementado y Aceptación
1. **Asignación e investigación (`INVESTIGATING`):**
   - El tutor de la sección o un administrador asigna la discrepancia a un responsable y registra notas de seguimiento (`notes`).
2. **Resolución formal (`RESOLVED`):**
   - Requiere motivo explicativo obligatorio.
   - Permite vincular opcionalmente una corrección formal en `app.corrections` (`correctionId`).
   - Incrementa de forma atómica y segura la versión optimista (`version`).
3. **Descarte motivado (`DISMISSED`):**
   - Permite archivar discrepancias generadas por desajustes técnicos sin impacto real, exigiendo motivo de descarte no vacío.
4. **Aislamiento de controles:**
   - La resolución de la discrepancia es puramente registral e informativa en `app.discrepancies`; no modifica los registros preexistentes de asistencia en aula ni de puerta.

## Verificación Automatizada
- **Suite de prueba:** `tests/integration/supervision-sup-04.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 8.09s sobre PostgreSQL 18.6 real:
  - `TC-SUP-04-P`: Aceptación positiva 1: Tutor asigna caso de su sección, agrega notas e investiga (pasa a INVESTIGATING).
  - `TC-SUP-04-P`: Aceptación positiva 2: Tutor resuelve discrepancia (RESOLVED) con motivo y vinculación a corrección formal.
  - `TC-SUP-04-P`: Aceptación positiva 3: ADMIN descarta discrepancia (DISMISSED) con motivo explícito.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 1: Cerrar caso (RESOLVED o DISMISSED) NO inventa asistencia ni modifica ambos controles.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 2: Modificar una discrepancia en estado terminal (RESOLVED o DISMISSED) es rechazado con ConflictError.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 3: Intentar resolver o descartar sin motivo obligatorio es rechazado con ValidationError.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 4: Conflicto de versión optimista (expectedVersion incorrecta) es rechazado con ConflictError.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 5: Tutor intentando modificar discrepancia de una sección ajena es rechazado con ForbiddenError.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 6: Asignación de tutor revocada elimina acceso inmediato con ForbiddenError.
  - `TC-SUP-04-N`: Invariante negativo obligatorio 7: Vinculación de corrección inexistente o de otro estudiante es rechazada con ValidationError.
- **Chequeo de tipos:** `npx tsc --noEmit` completado con código 0 y 0 errores.

## Trazabilidad y Archivos Modificados
- `src/server/contracts/dtos/supervision.ts`: Esquemas Zod y tipos `UpdateDiscrepancyInputSchema`, `UpdateDiscrepancyInput`.
- `src/server/supervision/supervision_service.ts`: Implementación de `updateDiscrepancy`.
- `tests/integration/supervision-sup-04.test.ts`: 10 pruebas de integración TDD.
- `odd/tasks/supervision-direccion-v3.md`: Trazabilidad ODD de `T-SUP-04` actualizada a DONE.
- `control/estado_implementacion.md`: Registro de estado de `T-SUP-04` actualizado a DONE.
