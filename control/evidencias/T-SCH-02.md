# Evidencia de tarea — T-SCH-02

- **ID:** T-SCH-02
- **Nombre:** Aulas físicas y uso
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-SCH-02, TC-SCH-02-P (un mismo salón físico admite secciones distintas en turnos opuestos, como Primaria en mañana y Secundaria en tarde simultáneamente para el mismo rango de fechas sin colisión ni cruce de asistencia; finalización controlada de asignación vía endRoomAssignment con versión y motivo), TC-SCH-02-N (rechazo con 409 ConflictError si dos secciones del mismo turno intentan ocupar el mismo salón en vigencias solapadas, rechazo con 400 ValidationError si el turno de la asignación es incompatible con el turno de la sección, rechazo con 409 ConflictError por versión desfasada en endRoomAssignment, y rechazo con 403 ForbiddenError para usuarios no administradores).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/02_glosario_y_modelo_escolar.md` (§1 Vocabulario único, §2 Cardinalidades), `docs/09_datos_maestros_importacion_y_carnets.md`, `docs/12_modelo_de_datos_y_transacciones.md` (§2 Diccionario lógico: `physical_rooms`, `room_assignments`), `contracts/openapi.yaml` (`/room-assignments`, `/room-assignments/{id}/end`), `backlog/02_estructura.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Migración 007 versionada y reversible (`007_room_assignments.sql`):** Creación de la tabla `app.room_assignments` con claves foráneas a `app.schools`, `app.sections`, `app.physical_rooms` y `app.shifts`, soporte de fechas `valid_from` y `valid_to`, columna `ended_at TIMESTAMPTZ` para finalizaciones lógicas inmediatas y `version INT NOT NULL DEFAULT 1`. Script de reversión probado en `007_room_assignments.down.sql`.
  - **Reutilización de aulas físicas sin cruce de asistencia (TC-SCH-02-P):** La identidad del grupo académico reside en la sección anual, no en el espacio físico. Un salón (p. ej. *Salón 204*) puede asignarse a Primaria 1.° A en turno Mañana y a Secundaria 3.° B en turno Tarde para exactamente el mismo período lectivo sin ninguna colisión.
  - **Detección matemática de solapamiento temporal por turno (TC-SCH-02-N):** El servicio valida que ningún salón físico sea asignado a más de una sección en el **mismo turno** durante fechas solapadas (`valid_from <= nuevo_valid_to AND valid_to >= nuevo_valid_from` donde `ended_at IS NULL`). Ante cualquier colisión, se aborta con 409 `ConflictError`.
  - **Coherencia estricta de turno:** Se valida que el `shiftId` de la asignación coincida obligatoriamente con el turno de la sección; de lo contrario se rechaza con 400 `ValidationError`.
  - **Finalización auditada con concurrencia optimista (`endRoomAssignment`):** Cierra la asignación marcando `ended_at = clock.now()`, ajustando `valid_to` a la fecha actual si fuera futura, e incrementando `version = version + 1`. Valida `expectedVersion` de manera atómica frente a colisiones concurrentes.
  - **Auditoría append-only:** Registro inmutable en `app.audit_events` (`ROOM_ASSIGNED`, `ROOM_ASSIGNMENT_ENDED`).

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 007_room_assignments`.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/structure-sch-02.test.ts` con 5 pruebas cubriendo TC-SCH-02-P y TC-SCH-02-N. Fallo limpio observado por ausencia de los métodos `assignRoom` y `endRoomAssignment`.
  - **Fase GREEN:** Incorporación de DTOs `RoomAssignmentInputSchema` y `RoomAssignmentSchema` en `src/server/contracts/dtos/structure.ts`, e implementación de `assignRoom` y `endRoomAssignment` en `src/server/structure/structure_service.ts`. 5/5 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba nuevo: [`tests/integration/structure-sch-02.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/structure-sch-02.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 88 pruebas pasando en 9 archivos.
- **Pruebas nuevas en esta tarea:** 5 pruebas precisas creadas y verificadas:
  - 1 prueba de escenario positivo TC-SCH-02-P:
    - Salón 204 admite asignación simultánea a Primaria 1.° A (Mañana) y Secundaria 3.° B (Tarde) para las mismas fechas sin colisión; finalización posterior de asignación vía `endRoomAssignment` con versión y motivo auditable.
  - 4 pruebas de escenario negativo TC-SCH-02-N:
    - Dos grupos del mismo turno intentando ocupar el mismo salón en fechas solapadas fallan con 409 `ConflictError`.
    - Asignación de salón especificando un turno incompatible con la sección falla con 400 `ValidationError`.
    - Desfasajes de versión en `endRoomAssignment` fallan con 409 `ConflictError` (concurrencia optimista).
    - Usuario no administrador es rechazado con 403 `ForbiddenError`.
- **Total acumulado:** **93 pruebas pasando** al 100 % en 10 archivos de prueba (tiempo: 4.08 s).
  - `tests/unit/clock-and-fixtures.test.ts` (12)
  - `tests/contract/contracts-and-adapters.test.ts` (26)
  - `tests/integration/db-foundation.test.ts` (5)
  - `tests/unit/smoke.test.ts` (2)
  - `tests/integration/auth-iam-01.test.ts` (10)
  - `tests/integration/auth-iam-02.test.ts` (10)
  - `tests/integration/auth-iam-03.test.ts` (8)
  - `tests/integration/auth-iam-04.test.ts` (7)
  - `tests/integration/structure-sch-01.test.ts` (8)
  - `tests/integration/structure-sch-02.test.ts` (5)

## 4. Próxima tarea elegible
- **Siguiente tarea elegible (orden estricto de backlog/00_indice.md):**
  - **`T-SCH-03`** — Horarios versionados (`RF-SCH-03`: configuración versionada e independiente de horarios de puerta y aula, cálculo de umbrales de apertura, puntualidad y cierre sin horas fijas quemadas en código).
