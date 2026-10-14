# Evidencia de tarea — T-SCH-01

- **ID:** T-SCH-01
- **Nombre:** Estructura escolar anual
- **Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** DONE
- **Requisitos y casos QA:** RF-SCH-01, TC-SCH-01-P (ADMIN administra configuración institucional, años lectivos con fechas y estados, y estructura de niveles, grados, turnos y secciones anuales con catálogos separados para Primaria mañana y Secundaria tarde), TC-SCH-01-N (rechazo de año lectivo con fechas invertidas startDate >= endDate, rechazo de año duplicado en la misma escuela con 409 ConflictError, rechazo de sección duplicada en el mismo grado/año con 409 ConflictError, rechazo de asignación de turno incompatible con el nivel del grado con 400 ValidationError, rechazo de updateConfig sin sesión con segundo factor verificado bajo política ADMIN_MFA con 403 ForbiddenError, control optimista de concurrencia que rechaza desfasajes de versión con 409 ConflictError, y bloqueo de usuarios no administradores con 403 ForbiddenError).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/02_glosario_y_modelo_escolar.md` (§1 Vocabulario único, §2 Cardinalidades, §5 Horarios reales pendientes), `docs/09_datos_maestros_importacion_y_carnets.md`, `docs/12_modelo_de_datos_y_transacciones.md` (§2 Diccionario lógico), `contracts/openapi.yaml` (`/school/config`, `/academic-years`, `/structure`), `backlog/02_estructura.md`, `qa/01_catalogo_casos.md`.
- **Decisiones aplicadas:**
  - **Migración 006 versionada y reversible (`006_structure_schema.sql`):** Creación de las tablas `app.levels`, `app.grades`, `app.shifts`, `app.sections`, `app.physical_rooms` y `app.gate_points`. Adición de columna `support_contact` en `app.schools` y constraint de unicidad `uq_academic_years_school_name` en `app.academic_years`. Script de reversión probado en `006_structure_schema.down.sql`.
  - **Catálogos rigurosamente separados por nivel y turno (TC-SCH-01-P):** Se modelan `Turno Mañana` vinculado al nivel `Primaria`, y `Turno Tarde` vinculado al nivel `Secundaria`. En la creación de secciones anuales se valida que el `level_id` del grado coincida estrictamente con el `level_id` del turno; cualquier intento de vincular un grado de Primaria a un turno de Secundaria o viceversa es abortado con `ValidationError`.
  - **Identidad de grupo académica estable:** La sección anual (`app.sections`) identifica al grupo escolar mediante la tupla única `(academic_year_id, grade_id, name)`. No se confunde la sección con el espacio físico ni con el aula.
  - **Protección privilegiada de configuración institucional (`ADMIN_MFA`):** La operación `updateConfig` exige rol `ADMIN` y token de sesión verificado con `mfaVerified: true`, impidiendo alteraciones no autorizadas a datos globales.
  - **Control de concurrencia optimista:** Tanto `updateConfig`, `updateYear` como `updateStructure` validan `expectedVersion` de manera atómica, garantizando protección frente a escrituras concurrentes.
  - **Auditoría inmutable append-only:** Registro de eventos en `app.audit_events` (`SCHOOL_CONFIG_UPDATED`, `ACADEMIC_YEAR_CREATED`, `ACADEMIC_YEAR_UPDATED`, `STRUCTURE_ITEM_CREATED`, `STRUCTURE_SECTION_UPDATED`).

## 2. Comandos ejecutados y resultados
- Migraciones:
  - `npm run db:migrate`:
    - Salida: `[Migrator] Migraciones aplicadas: 006_structure_schema`.
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/integration/structure-sch-01.test.ts` con 8 pruebas cubriendo TC-SCH-01-P y TC-SCH-01-N. Fallo limpio observado por ausencia inicial de `StructureService`.
  - **Fase GREEN:** Creación de DTOs en `src/server/contracts/dtos/structure.ts` e implementación de `StructureService` en `src/server/structure/structure_service.ts`. 8/8 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba nuevo: [`tests/integration/structure-sch-01.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/structure-sch-01.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 80 pruebas pasando en 8 archivos.
- **Pruebas nuevas en esta tarea:** 8 pruebas precisas creadas y verificadas:
  - 1 prueba de escenario positivo TC-SCH-01-P:
    - ADMIN administra configuración escolar, años lectivos y estructura con catálogos separados Primaria mañana y Secundaria tarde, creando niveles, turnos, grados y secciones anuales con claves estables y actualizaciones versionadas.
  - 7 pruebas de escenario negativo TC-SCH-01-N:
    - Año con fechas inválidas (`startDate >= endDate`) es rechazado con error de validación.
    - Año duplicado con el mismo nombre en la escuela es rechazado con `ConflictError`.
    - Sección duplicada en el mismo año y grado es rechazada con `ConflictError`.
    - Asignación de turno incompatible con el nivel educativo del grado es rechazada con `ValidationError`.
    - Modificación de configuración institucional sin MFA verificado es rechazada con `ForbiddenError` (`ADMIN_MFA`).
    - Desfasajes de versión en actualización fallan con `ConflictError` (concurrencia optimista).
    - Usuario sin rol ADMIN es rechazado con `ForbiddenError`.
- **Total acumulado:** **88 pruebas pasando** al 100 % en 9 archivos de prueba (tiempo: 4.24 s).
  - `tests/unit/clock-and-fixtures.test.ts` (12)
  - `tests/contract/contracts-and-adapters.test.ts` (26)
  - `tests/integration/db-foundation.test.ts` (5)
  - `tests/unit/smoke.test.ts` (2)
  - `tests/integration/auth-iam-01.test.ts` (10)
  - `tests/integration/auth-iam-02.test.ts` (10)
  - `tests/integration/auth-iam-03.test.ts` (8)
  - `tests/integration/auth-iam-04.test.ts` (7)
  - `tests/integration/structure-sch-01.test.ts` (8)

## 4. Próxima tarea elegible
- **Siguiente tarea elegible (orden estricto de backlog/00_indice.md):**
  - **`T-SCH-02`** — Aulas físicas y uso (asignación de salón a sección por turno/vigencia preservando la identidad del grupo y evitando colisiones temporales).
