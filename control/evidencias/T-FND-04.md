# Evidencia de tarea — T-FND-04

- **ID:** T-FND-04
- **Nombre:** Validar contratos y adaptadores base
- **Fase:** 1 · **Tipo:** FOUNDATION · **Estado:** DONE
- **Requisitos y casos QA:** Gate G1, RNF-01 (integridad transaccional), RNF-02 (seguridad y no filtrado de datos), RF-GAT-04, RF-CLA-09, RF-FAM-01.
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/01_vision_alcance_y_decisiones.md`, `docs/11_arquitectura_c4.md` (§3, §4, §5), `docs/13_api_y_contratos.md`, `docs/19_pruebas_calidad_y_aceptacion.md`, `docs/20_decisiones_pendientes_y_riesgos.md`, `contracts/openapi.yaml`, `contracts/eventos.schema.json`, `contracts/ejemplos_validacion.json`.
- **Decisiones aplicadas:**
  - **Validación estructural de contratos:** `contracts/openapi.yaml` (OpenAPI 3.1.1 con 100+ operaciones), `contracts/eventos.schema.json` (JSON Schema Draft 2020-12) y `contracts/operaciones.json`.
  - **DTOs estrictos con Zod:**
    - `GateConfirmInputSchema`: Exige `previewId` UUID v4; rechaza estrictamente cualquier propiedad adicional (.strict()) como `studentId` o valores no UUID.
    - `CloseInputSchema`: Exige `closePreviewId` UUID v4 y `expectedVersion` >= 1; prohíbe listas libres de ausentes o campos inesperados.
    - `GuardianPatchSchema`: Exige `displayName`, `expectedVersion` >= 1 y `reason` no vacía; prohíbe `name` u otros campos.
  - **Validador canónico de eventos:** Implementado en `src/server/contracts/events.ts` con discriminación estricta de los 8 tipos de evento, verificación de correspondencia 1:1 con `aggregateType`, exigencia de `schemaVersion = 1` y rechazo estricto de campos adicionales o datos personales no autorizados en el payload.
  - **Manejo canónico de errores (docs/13):**
    - Modelo: `{ error: { code, message, correlationId, retryable, details } }`.
    - Códigos canónicos: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VERSION_CONFLICT`, `IDEMPOTENCY_MISMATCH`, `PREVIEW_EXPIRED`, `INTERNAL_ERROR`.
    - Enmascaramiento total de errores SQL o de infraestructura; cero filtrado de datos sensibles de menores.
  - **Correlation ID y trazabilidad:** Generación de UUID v4, validación de formato y resolución inteligente desde `X-Correlation-ID`.
  - **Unidad de Trabajo (UnitOfWork) transaccional:**
    - Cero llamadas de red externas dentro de la transacción PostgreSQL.
    - Auditoría append-only en `app.audit_events` garantizada dentro del mismo commit.
    - Rollback automático e inmediato ante cualquier excepción.

## 2. Comandos ejecutados y resultados
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/contract/contracts-and-adapters.test.ts` con 26 pruebas iniciales. Ejecución observada con fallo limpio por ausencia de módulos de contratos.
  - **Fase GREEN:** Implementación de `src/server/contracts/{errors,correlation,events}.ts`, `src/server/contracts/dtos/` y `src/server/db/unit_of_work.ts`. Ejecución con 33/33 pruebas pasando.
  - **Fase REFACTOR:** Verificación estricta de tipos con `npm run typecheck` (`tsc --noEmit`), completado con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba: [`tests/contract/contracts-and-adapters.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/contract/contracts-and-adapters.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 7 pruebas pasando (2 unitarias + 5 integración DB).
- **Pruebas nuevas en esta tarea:** 26 pruebas precisas creadas y verificadas:
  - 3 pruebas de integridad y estructura de contratos canónicos (`openapi.yaml`, `eventos.schema.json`, `operaciones.json`).
  - 15 pruebas de vectores oficiales de `contracts/ejemplos_validacion.json` (`CF-01` a `CF-15`):
    - `CF-01` a `CF-03` (GateConfirmInput): Válido con UUID, inválido con campo extra o no UUID.
    - `CF-04` a `CF-06` (CloseInput): Válido con versión >= 1, inválido con version 0 o lista de ausentes.
    - `CF-07` a `CF-08` (GuardianPatch): Válido con displayName/reason, inválido con name.
    - `CF-09` a `CF-13` (GateEntryConfirmed.v1): Válido canónico, inválido por aggregateType mismatch, context mismatch, studentName extra o schemaVersion 2.
    - `CF-14` a `CF-15` (ClassroomSessionClosed.v1): Válido con closureCycle, inválido sin closureCycle.
  - 3 pruebas de formateo canónico y seguro de errores (incluye VERSION_CONFLICT y enmascaramiento SQL).
  - 2 pruebas de generación, validación y propagación de Correlation ID.
  - 3 pruebas de Unidad de Trabajo transaccional (commit atómico, rollback automático ante excepción y persistencia de evento en `app.audit_events`).
- **Total acumulado:** **33 pruebas pasando** al 100 % en 3 archivos (tiempo de ejecución: 1.01 s).

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgos:** Ninguno. Todos los DTOs, validaciones de eventos, errores y transacciones cumplen las especificaciones de v3.
- **Siguiente tarea elegible (orden estricto):**
  - **`T-FND-05`** — Crear fixtures y reloj controlado de pruebas (datasets sintéticos para ~800 estudiantes, hermanos, secciones de primaria/secundaria y reloj configurable sin confiar en el cliente).
