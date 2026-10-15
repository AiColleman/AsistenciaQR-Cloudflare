# Evidencia de Implementación: T-OPS-06 (RF-OPS-06)

## Datos de la Tarea
- **ID:** T-OPS-06
- **Requisito:** RF-OPS-06 (Privacidad y retención)
- **Operaciones:** `createRetentionPolicy`, `listRetentionPolicies`, `createPrivacyRequest`, `listPrivacyRequests`, `decidePrivacyRequest`, `previewRetention`, `executeRetention`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/privacy.ts` (`RetentionCategorySchema`, `RetentionActionSchema`, `CreateRetentionPolicyInputSchema`, `RetentionPolicySchema`, `PrivacyRequestTypeSchema`, `PrivacyRequestStatusSchema`, `CreatePrivacyRequestInputSchema`, `PrivacyRequestSchema`, `DecidePrivacyRequestInputSchema`, `PreviewRetentionInputSchema`, `PreviewRetentionResultSchema`, `ExecuteRetentionInputSchema`, `ExecuteRetentionResultSchema`)
- **Módulos:**
  - `db/migrations/039_privacy_and_retention.sql` (migración de tablas `app.retention_policies` y `app.privacy_requests` con RLS, permisos e índices)
  - `db/migrations/039_privacy_and_retention.down.sql` (rollback de migración 039)
  - `src/server/contracts/dtos/privacy.ts` (contratos formales de políticas y solicitudes de privacidad ARCO)
  - `src/server/contracts/dtos/index.ts` (exportación centralizada de DTOs)
  - `src/server/operations/privacy_service.ts` (servicio de retención, solicitudes ARCO, simulación dry-run y purga autorizada)
  - `tests/integration/privacy-ops-06.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `fa7610d`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 43 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`)
- **Pruebas implementadas en esta tarea:** 12 pruebas (5 positivas `TC-OPS-06-P`, 7 negativas `TC-OPS-06-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-06:** 55 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (12/12 passing en 4.23s)

## Comportamiento Implementado
1. **Configuración y Consulta de Políticas de Retención Institucional (TC-OPS-06-P-01):**
   - **Aceptación:** Administrador escolar configura políticas por categoría (`STUDENTS`, `ATTENDANCE`, `CREDENTIALS_PHOTOS`, `JUSTIFICATIONS`, `AUDIT`, `EXPORTS_IMPORTS`, `BACKUPS`) con plazos específicos, acción (`PURGE`, `ANONYMIZE`) y fundamento legal según Ley 29733 y DS 016-2024-JUS.
   - Audita la acción inmutablemente como `RETENTION_POLICY_CONFIGURED` en `app.audit_events`.

2. **Solicitudes de Privacidad y Ejercicio de Derechos ARCO (TC-OPS-06-P-02 / TC-OPS-06-P-03):**
   - Apoderados verificados pueden solicitar ejercicio de derechos ARCO (`ARCO_ACCESS`, `ARCO_RECTIFICATION`, `ARCO_CANCELLATION`, `ARCO_OPPOSITION`, `RETENTION_REVIEW`) exclusivamente para sus representados con vínculo familiar activo en `app.guardian_student_links`.
   - Administrador escolar evalúa y decide la solicitud (`APPROVED` o `REJECTED`) con motivo formal mínimo de 10 caracteres y control de concurrencia optimista (`expectedVersion`).
   - Soporte para marcar excepción por controversia activa (`has_active_controversy: true`), suspendiendo cualquier purga por litigios o trámites en curso.

3. **Simulación Dry-Run sin Mutación de Datos (TC-OPS-06-P-04):**
   - **Criterio de aceptación positivo obligatorio:** «Simulación informa filas/objetos afectados sin borrarlos».
   - `previewRetention` calcula las filas y objetos alcanzados por la política de retención o solicitud aprobada (`gateEntries`, `classResults`, `photos`), descontando las exclusiones por controversia activa.
   - **Verificado:** Los registros permanecen íntegros y accesibles en la base de datos tras la simulación (0 filas eliminadas).

4. **Ejecución Autorizada con Preservación de Controversias y Auditoría (TC-OPS-06-P-05):**
   - Exclusivo para administradores escolares.
   - Purgas por categoría o solicitud aprobada respetan estrictamente las controversias activas (los expedientes con controversia se excluyen del borrado).
   - Registra evento `RETENTION_PURGE_EXECUTED` en `app.audit_events`.
   - Invariante de seguridad: `app.audit_events` no se trunca ni elimina; su inmutabilidad se preserva por diseño.

5. **Invariante de Fallo Obligatorio y Casos Negativos (TC-OPS-06-N-01 a TC-OPS-06-N-07):**
   - **Negativo obligatorio:** «Apoderado no ejecuta purga directa ni elimina datos ajenos». Verificado: `executeRetention` invocado por apoderado lanza `ForbiddenError`.
   - Apoderado sin vínculo activo con el estudiante es rechazado con `ForbiddenError` al intentar crear solicitudes o consultar información ajena.
   - Docente (`TEACHER`) no puede acceder ni administrar políticas de retención (`ForbiddenError`).
   - Modificación concurrente lanza `ConflictError`.
   - Intento de ejecutar retención sobre solicitudes con controversia activa lanza `ConflictError`.
   - Motivo menor a 10 caracteres lanza `ValidationError`.
   - Estudiante o solicitud inexistente lanza `NotFoundError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/privacy-ops-06.test.ts`
- **Resultados:** 12 tests ejecutados, 12 exitosos (100% GREEN) en 4.23s sobre PostgreSQL 18.6 real:
  - `TC-OPS-06-P-01`: Administrador configura y lista políticas de retención institucional.
  - `TC-OPS-06-P-02`: Apoderado verificado crea solicitud de privacidad (ARCO) para su estudiante asignado.
  - `TC-OPS-06-P-03`: Administrador evalúa y aprueba solicitud de privacidad con motivo y control de versión.
  - `TC-OPS-06-P-04`: Simulación (dry-run) informa filas y objetos afectados sin borrarlos (Criterio de Aceptación Positivo obligatorio).
  - `TC-OPS-06-P-05`: Ejecución autorizada de retención purga registros, respeta controversias activas y audita la acción.
  - `TC-OPS-06-N-01`: Apoderado no ejecuta purga directa (Invariante obligatorio de seguridad).
  - `TC-OPS-06-N-02`: Apoderado no puede crear solicitud ni consultar datos de estudiante sin vínculo familiar activo verificado.
  - `TC-OPS-06-N-03`: Usuario docente (TEACHER) no puede gestionar políticas ni listar solicitudes de privacidad.
  - `TC-OPS-06-N-04`: Intentar decidir solicitud con versión concurrente incompatible lanza ConflictError.
  - `TC-OPS-06-N-05`: Intentar ejecutar retención sobre solicitud con controversia activa lanza ConflictError.
  - `TC-OPS-06-N-06`: Ejecutar retención con motivo menor a 10 caracteres lanza ValidationError.
  - `TC-OPS-06-N-07`: Solicitud o estudiante inexistente lanza NotFoundError.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores (código de salida 0).

## Archivos Afectados
- `db/migrations/039_privacy_and_retention.sql` (migración DDL)
- `db/migrations/039_privacy_and_retention.down.sql` (rollback DDL)
- `src/server/contracts/dtos/privacy.ts` (contratos y esquemas DTO)
- `src/server/contracts/dtos/index.ts` (exportación centralizada)
- `src/server/operations/privacy_service.ts` (servicio de retención y privacidad)
- `tests/integration/privacy-ops-06.test.ts` (suite de pruebas TDD de integración)
- `odd/tasks/operacion-seguridad-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-OPS-06.md` (este documento de evidencia)
