# Evidencia de Implementación: T-OPS-04 (RF-OPS-04)

## Datos de la Tarea
- **ID:** T-OPS-04
- **Requisito:** RF-OPS-04 (Separación de Notificaciones Futuras)
- **Operaciones:** Puerto futuro `NotificationChannel.send(...)`, guard de aislamiento de Fase 1 `NotificationDispatcher.dispatch(...)`, consulta de estado `isAttendanceNotificationEnabled()`
- **Contratos:** DTOs y schemas en `src/server/contracts/notifications.ts` (`NotificationChannelTypeSchema`, `NotificationSendResultStatusSchema`, `NotificationEventReferenceSchema`, `NotificationRecipientReferenceSchema`, `NotificationSendResultSchema`, `NotificationChannel`, `NotificationPolicyConfig`)
- **Módulos:**
  - `src/server/contracts/notifications.ts` (contratos formales de puerto futuro de notificaciones según docs/17 §4 y §5)
  - `src/server/operations/notification_dispatcher.ts` (despachador con bloqueo estricto de canales externos de asistencia en Fase 1 y prevención de replay masivo de histórico en Fase 2)
  - `tests/integration/notifications-ops-04.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 24 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`)
- **Pruebas implementadas en esta tarea:** 8 pruebas (5 positivas `TC-OPS-04-P`, 3 negativas `TC-OPS-04-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-04:** 32 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (8/8 passing en 2.09s)

## Comportamiento Implementado
1. **Funcionamiento 100% Autónomo en Fase 1 sin Dependencias Externas (TC-OPS-04-P):**
   - **Aceptación positiva:** «Guardado/historial funciona sin proveedor push/WhatsApp/SMS».
   - **Verificado:** El registro de puerta (`app.gate_entries`), la toma de asistencia en aula (`app.class_results`), el cierre de aula (`app.class_sessions` en estado `CLOSED`) y la publicación transaccional en `app.outbox_events` y `app.event_deliveries` funcionan al 100% sin requerir ningún proveedor de mensajería externa ni suscripción a servicios push/WhatsApp/SMS.
   - La consulta familiar en el Portal Familiar (`familyPortalService.getFamilyToday`) obtiene la información directamente desde las proyecciones autorizadas de asistencia de puerta y aula, sin requerir ni consultar falsas tablas de «notificaciones enviadas».

2. **Invariante de Bloqueo Estricto y 0 Llamadas Salientes en Fase 1 (TC-OPS-04-N):**
   - **Negativo / fallo obligatorio:** «Prueba de fase1 no hace llamadas de envío de asistencia, incluso al cerrar aula».
   - **Verificado:** Ante intentos de despacho de eventos de asistencia escolar (`GateEntryConfirmed.v1`, `GateEntryCorrected.v1`, `ClassroomAttendanceRecorded.v1`, `ClassroomSessionClosed.v1`, etc.) o canales externos (`SMS`, `WHATSAPP`, `PUSH`), el `NotificationDispatcher` bloquea de inmediato la operación devolviendo el estado tipado `DISABLED_IN_PHASE1`, garantizando estrictamente **0 llamadas salientes a red externa**.
   - `isAttendanceNotificationEnabled()` retorna invariablemente `false` bajo configuración de Fase 1.

3. **Contrato de Puerto Futuro de Notificaciones (docs/17 §5):**
   - Implementado el contrato tipado `NotificationChannel.send(eventReference, recipientReference, templateVersion, idempotencyKey)`.
   - Devuelve estados tipados (`PROVIDER_ACCEPTED`, `DEVICE_DELIVERED`, `FAILED`, `REJECTED`, `DISABLED_IN_PHASE1`, `EXPIRED`) y jamás promete «padre informado» ni entrega exactly-once.
   - En Fase 2, se valida la regla de corte temporal `delivery_enabled_from`: los eventos ocurridos antes de dicha fecha son rechazados con estado `REJECTED`, impidiendo el bombardeo de meses históricos acumulados a las familias al encender el canal en el futuro.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/notifications-ops-04.test.ts`
- **Resultados:** 8 tests ejecutados, 8 exitosos (100% GREEN) en 2.09s sobre PostgreSQL 18.6 real:
  - `TC-OPS-04-P-01`: Guardado de asistencia en puerta y aula funciona con normalidad sin proveedor push/WhatsApp/SMS.
  - `TC-OPS-04-P-02`: Cierre de aula completa el flujo normativo y genera eventos outbox sin requerir proveedor de mensajería.
  - `TC-OPS-04-P-03`: Consulta de historial familiar funciona directamente desde las proyecciones de asistencia sin falsas notificaciones.
  - `TC-OPS-04-P-04`: Contrato de puerto futuro NotificationChannel devuelve resultados tipados con idempotencia.
  - `TC-OPS-04-P-05`: Regla de corte temporal en Fase 2 (delivery_enabled_from) previene replay masivo de meses históricos.
  - `TC-OPS-04-N-01`: Invariante obligatorio de Fase 1: En Fase 1 no se efectúan llamadas de red de envío de asistencia (0 llamadas salientes).
  - `TC-OPS-04-N-02`: Consulta isAttendanceNotificationEnabled devuelve false en Fase 1.
  - `TC-OPS-04-N-03`: Despacho en Fase 2 a canal no registrado o inactivo falla con error tipado FAILED.
- **Compilación TypeScript:** `npx tsc --noEmit` completado con 0 errores (código de salida 0).

## Archivos Afectados
- `src/server/contracts/notifications.ts` (contratos y tipos del puerto de notificación)
- `src/server/operations/notification_dispatcher.ts` (implementación de despachador y guard de Fase 1)
- `tests/integration/notifications-ops-04.test.ts` (suite de pruebas TDD de integración)
- `odd/tasks/operacion-seguridad-v3.md` (especificación y log de avance ODD)
- `control/estado_implementacion.md` (trazabilidad y estado del proyecto)
- `control/evidencias/T-OPS-04.md` (este documento de evidencia)
