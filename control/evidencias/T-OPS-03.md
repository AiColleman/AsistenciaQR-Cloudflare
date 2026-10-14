# T-OPS-03 — Outbox y consumidores internos

Estado: DONE. Fecha: 2026-10-14. Alcance exclusivo: RF-OPS-03; no se inicia otra tarea.

Seguimiento: `odd/tasks/operacion-seguridad-v3.md`, T-OPS-03, S7.

## Intención y fuentes

Implementar la publicación atómica de eventos en la tabla outbox dentro de la misma transacción de negocio, y el procesamiento desacoplado mediante consumidores internos con leases, tokens de fencing crecientes y deduplicación estricta por evento y consumidor.
Fuentes: backlog/12_operacion.md, docs/12 (orden transaccional y event_deliveries), docs/17 (sección 3 Transaccionalidad y replay), contracts/eventos.schema.json, RF-OPS-03 y TC-OPS-03-P/N.

## Comportamiento entregado

- **Esquema de entregas (`app.event_deliveries`):**
  - Migración `031_event_deliveries_schema.sql` (y rollback `.down.sql`).
  - Columnas: `id`, `event_id` (FK a `app.outbox_events`), `consumer`, `state` (`PENDING`, `PROCESSING`, `DELIVERED`, `FAILED`, `DEAD_LETTER`), `attempts`, `max_attempts`, `lease_owner`, `lease_until`, `fencing_token`, `last_error`, `next_attempt`, `delivered_at`, `created_at`, `updated_at`.
  - Restricción única: `uq_event_deliveries_event_consumer UNIQUE (event_id, consumer)` para garantizar deduplicación a nivel de base de datos.
- **Servicio de Outbox ([`OutboxService`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/operations/outbox_service.ts)):**
  - **`publishEvent`:** Valida el evento contra [`validateDomainEvent`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/events.ts) y persiste atómicamente el evento en `app.outbox_events` y las filas correspondientes en `app.event_deliveries` para cada consumidor objetivo dentro de la misma transacción SQL.
  - **`claimDeliveries`:** Reclamo atómico usando `FOR UPDATE SKIP LOCKED` para concurrencia limpia entre múltiples workers simultáneos. Asigna `lease_owner`, establece `lease_until = NOW() + INTERVAL`, e incrementa atómicamente el `fencing_token`.
  - **`acknowledgeDelivery` (Ack condicional):** Actualiza el estado a `DELIVERED` única y condicionalmente si el worker es el dueño legítimo del lease (`lease_owner`), el `fencing_token` coincide exactamente y `lease_until >= NOW()`. Si el lease expiró o fue reclamado por otro worker con un token superior, rechaza con `ConflictError` (`LEASE_LOST`), impidiendo que un worker retrasado sobrescriba el estado (**TC-OPS-03-N**).
  - **`failDelivery`:** Programa reintentos automáticos con backoff exponencial (`2^attempts` segundos). Al superar `max_attempts`, transiciona automáticamente el estado a `DEAD_LETTER`.
  - **`renewLease`:** Permite extender el `lease_until` de forma condicional para operaciones largas.

## Evidencia observada

- **Pruebas de integración ([`tests/integration/outbox-ops-03.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/outbox-ops-03.test.ts)):**
  - 6/6 pruebas pasando en Vitest con PostgreSQL real.
  - Publicación y validación: eventos válidos se persisten con sus entregas; eventos con esquema o payload inválido se rechazan sin persistir (`ValidationError`).
  - **TC-OPS-03-P:** Repetir consumidor actualiza una sola vez la proyección/incidencia gracias a la deduplicación de eventos.
  - **TC-OPS-03-N:** Worker con lease vencido no confirma encima de nuevo propietario; rechazo estricto con `ConflictError` (`LEASE_LOST`) cuando el lease expiró y otro worker obtuvo un `fencing_token` superior.
  - Reintentos con backoff: incremento de intentos y transición verificada a `DEAD_LETTER` al alcanzar el límite de fallos.
  - Concurrencia limpia: 3 workers concurrentes distribuyen 6 eventos sin solapamiento de claims gracias a `FOR UPDATE SKIP LOCKED`.
- **Tipos de TypeScript (`npm run typecheck`):**
  - `tsc --noEmit` completado con código 0 sin errores.
- **Regresión completa de la suite (`npm test`):**
  - **40/40 archivos de prueba pasando**, **331/331 pruebas pasando**, código 0 en Vitest 3.2.7 con PostgreSQL local real. Cero regresiones.

## Archivos y límite de reversión

- `db/migrations/031_event_deliveries_schema.sql` y `.down.sql`: tabla de entregas con leases.
- `src/server/contracts/dtos/outbox.ts`: DTOs y validación de estados de entrega.
- `src/server/contracts/dtos/index.ts`: exportación pública de outbox DTOs.
- `src/server/operations/outbox_service.ts`: servicio central de publicación, reclamo con leases, ack condicional y dead-letter.
- `tests/integration/outbox-ops-03.test.ts`: pruebas de integración del patrón outbox/consumidores.
- `control/estado_implementacion.md`, `odd/tasks/operacion-seguridad-v3.md`, esta evidencia: trazabilidad y cierre.

Reversión: ejecutar `npm run db:rollback` revierte la migración 031; eliminar los archivos nuevos desinstala la capacidad sin afectar tablas ni transacciones previas.

## Aprobaciones y límites

- Autorización del propietario: orden «aya entonces adelante», avance secuencial de T-OPS-03.
- No aplica aprobación visual (Stitch): es funcionalidad backend de mensajería interna transaccional.
- Riesgos gestionados: ítem 1 (persistencia e integridad de eventos outbox) e ítem 4 (concurrencia de workers, leases y fencing tokens).

## Continuación

T-OPS-03 cerrada con servicio, base de datos, DTOs y pruebas verificadas.
Con T-OPS-01, T-OPS-02 y T-OPS-03 completadas, se desbloquean todas las dependencias para:
* **T-CLA-04 (Presencia confirmada en aula)** en `backlog/07_aula.md`.
* O continuar con la siguiente del bloque OPS: **T-OPS-04 (Separación de notificaciones futuras)** en `backlog/12_operacion.md`.
