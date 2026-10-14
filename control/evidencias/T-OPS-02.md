# T-OPS-02 — Operaciones idempotentes inciertas

Estado: DONE. Fecha: 2026-10-14. Alcance exclusivo: RF-OPS-02; no se inicia otra tarea.

Seguimiento: `odd/tasks/operacion-seguridad-v3.md`, T-OPS-02, S5–S6.

## Intención y fuentes

Implementar la reserva de claves de idempotencia ligadas a actor y operación, verificación de hash canónico determinista de request, recuperación de respuestas perdidas por timeout sin segundas escrituras, y consulta de operaciones mediante la operación `getOperation` (`GET /api/v1/operations/{operationKey}?operationName=...`) según OpenAPI y docs/12–13.
Fuentes: backlog/12_operacion.md, docs/12 (orden transaccional e idempotency_records), docs/13 (sección 3 Idempotencia), ADR-08, RF-OPS-02 y TC-OPS-02-P/N.

## Comportamiento entregado

- **Hash canónico determinista (`computeCanonicalRequestHash`):** Ordenamiento recursivo y determinista de propiedades JSON para cálculo de SHA-256 sin depender del orden de serialización de claves.
- **Reserva de operación (`reserveOperation`):**
  - Paso 1 del orden transaccional (docs/12).
  - Inserta o verifica la clave en `app.idempotency_records` con estado inicial `PENDING`.
  - Si la clave ya existe con un `requestHash` diferente, lanza `IdempotencyMismatchError` (409 IDEMPOTENCY_MISMATCH) previniendo segundas escrituras.
  - Si la clave está actualmente `PENDING`, lanza `OperationInProgressError` (409 OPERATION_IN_PROGRESS).
  - Si la clave ya fue completada exitosamente (`SUCCEEDED` o `COMPLETED`), retorna `{ status: 'REPLAY' }` con el recurso y cuerpo comprometido previamente, sin ejecutar trabajo redundante.
  - Soporta resolución concurrente mediante `ON CONFLICT (actor_id, operation_name, idempotency_key) DO NOTHING` y relectura atómica.
- **Finalización de operación (`completeOperation` / `failOperation`):**
  - Paso 5 del orden transaccional (docs/12).
  - Actualiza el estado a `SUCCEEDED` (o `FAILED`), asociando `http_status`, `resource_id` y `response_body` / `safeResult`.
- **Consulta `getOperation` (`GET /api/v1/operations/{operationKey}?operationName=...`):**
  - Valida cookie de sesión contractual `school_session` (401 si ausente o inválida).
  - Autorización por objeto estricta (`x-permission: OWNER`): comprueba que el usuario autenticado sea el creador del registro (`row.actor_id === session.accountId`), lanzando 403 `FORBIDDEN` en caso contrario.
  - Devuelve 404 `NOT_FOUND` si la clave no existe.
  - Devuelve 422 `VALIDATION_ERROR` ante claves que no son UUID, parámetros de consulta faltantes, vacíos, duplicados o no permitidos.
  - Formato de respuesta `Operation` conforme a `contracts/openapi.yaml`: `operationKey`, `operationName`, `status` (`PENDING`, `SUCCEEDED`, `FAILED`), `resourceId`, `httpStatus`, `safeResult` (`Ack` o `null`).
  - Cabeceras de seguridad: `Cache-Control: private, no-store`, `x-correlation-id`, `Content-Type: application/json; charset=utf-8`.
- **Evolución de base de datos:**
  - Migración `030_idempotency_operations.sql` (`030_idempotency_operations.down.sql`): permite columnas nulas en reservación previa (`response_body`, `http_status`) y default de expiración `NOW() + INTERVAL '7 days'`.

## Evidencia observada

- **Pruebas unitarias y de integración (`tests/integration/operations-ops-02.test.ts`):**
  - 9/9 pruebas pasando.
  - TC-OPS-02-P: ciclo de reserva, simulación de timeout y recuperación replay sin segunda escritura.
  - TC-OPS-02-N: rechazo con `IdempotencyMismatchError` (409) al reutilizar la clave con payload distinto; persistencia intacta del recurso previo.
  - Concurrencia: 5 reservaciones simultáneas con la misma clave resultan en exactamente 1 `RESERVED` y 4 rechazadas con `OperationInProgressError`.
  - Seguridad: autorización `OWNER` deniega con 403 a otros usuarios; 404 ante claves inexistentes; 422 ante UUID inválido o nombre vacío.
- **Pruebas de integración HTTP (`tests/integration/operations-http-ops-02.test.ts`):**
  - 9/9 pruebas pasando.
  - Exige cookie contractual `school_session` (401 UNAUTHORIZED).
  - 200 OK para el OWNER con respuesta conforme a `OperationSchema` y `Cache-Control: private, no-store`.
  - 403 FORBIDDEN para usuarios distintos al dueño.
  - 404 NOT_FOUND ante clave inexistente.
  - 422 VALIDATION_ERROR ante parámetros inválidos, duplicados o inesperados.
- **Comprobación de tipos (`npm run typecheck`):**
  - `tsc --noEmit` completado con código 0 sin errores.
- **Regresión completa de la suite (`npm test`):**
  - **39/39 archivos de prueba pasando**, **325/325 pruebas pasando**, código 0 en Vitest 3.2.7 con PostgreSQL local real.
  - Todos los fixtures son sintéticos con UUID propios y limpieza/rollback correspondiente.

## Archivos y límite de reversión

- `db/migrations/030_idempotency_operations.sql` y `db/migrations/030_idempotency_operations.down.sql`: migración de esquema.
- `src/server/contracts/dtos/operation.ts`: DTOs de `Operation`, `OperationStatus`, `GetOperationQuery`.
- `src/server/contracts/dtos/index.ts`: exportación pública de DTOs.
- `src/server/contracts/errors.ts`: clase `OperationInProgressError` (409 OPERATION_IN_PROGRESS).
- `src/server/operations/operation_service.ts`: servicio central de reserva, completado, fallo y consulta de operaciones.
- `src/app/api/v1/operations/[operationKey]/route.ts`: handler HTTP Next.js para `GET /api/v1/operations/{operationKey}`.
- `tests/integration/operations-ops-02.test.ts` y `tests/integration/operations-http-ops-02.test.ts`: pruebas de servicio y endpoint HTTP.
- `control/estado_implementacion.md`, `odd/tasks/operacion-seguridad-v3.md`, esta evidencia: trazabilidad y cierre.

Reversión: ejecutar `npm run db:rollback` revierte la migración 030; eliminar los archivos nuevos desinstala la capacidad sin afectar tablas ni servicios previos.

## Aprobaciones y límites

- Autorización del propietario: orden «si adelnte», avance exclusivo y secuencial de T-OPS-02.
- No aplica aprobación visual (Stitch): es funcionalidad backend de infraestructura transaccional y API; no hay cambios de UI.
- Riesgos gestionados: ítem 1 (datos e integridad de idempotencia) e ítem 4 (concurrencia de reservaciones atómicas).
- Sin datos reales de menores ni credenciales externas.

## Continuación

T-OPS-02 cerrada con servicio, base de datos, DTOs y endpoint HTTP verificados. Próxima tarea elegible: T-OPS-03 (Outbox y consumidores internos), que permanece PENDING y no ha sido iniciada.
