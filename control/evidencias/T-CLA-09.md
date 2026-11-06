# Evidencia de Implementación: T-CLA-09 (RF-CLA-09)

> **Actualización 2026-11-05:** el cierre ya no crea faltas de aula. La evidencia original de conversión a ausencia se conserva como historial y se reemplaza por la adaptación descrita al final.

## Datos de la Tarea
- **ID:** T-CLA-09
- **Requisito:** RF-CLA-09 (Cierre atómico del aula)
- **Operaciones:** `closeClassSession` (`POST /class/sessions/{id}/close`)
- **Contrato:** DTO `CloseInput` (`{ closePreviewId: UUID, expectedVersion: number }`) -> `ClassSessionSummary`
- **Estado:** DONE
- **Fecha:** 2026-10-14
- **Entorno:** PostgreSQL 18.6 real, Node.js v20, Vitest v3.2.7

## Comportamiento Implementado
1. **Validación de ClosePreview y Expiración:**
   - Requiere `closePreviewId` válido existente en `app.close_previews`.
   - Verifica expiración con reloj del servidor (`expires_at < now`), rechazando con `PreviewExpiredError` (`PREVIEW_EXPIRED`).
   - Verifica estado del preview: rechaza si ya fue consumido (`CONSUMED`) o cancelado con `ConflictError` (`CLOSE_PREVIEW_STALE`).
   - Verifica sincronización optimista: comprueba que ni la sesión (`session.version === preview.session_version`) ni el padrón (`session.roster_version === preview.roster_version`) hayan cambiado desde la emisión del preview. Si hay desfase por registros concurrentes, rechaza con `ConflictError` (`CLOSE_PREVIEW_STALE`).
2. **Serialización y Transaccionalidad:**
   - Bloqueo pesimista `SELECT ... FOR UPDATE` sobre `app.class_sessions` para garantizar atomicidad estricta contra escrituras concurrentes.
3. **Conversión Atómica de Alumnos Pendientes:**
   - Todos los alumnos del padrón con estado `PENDING` (sin registro activo ni exención) son convertidos automáticamente a `ABSENT` (`status = 'ACTIVE'`, `presence = 'ABSENT'`).
   - Cumplimiento de regla de negocio: `effective_arrival_at = NULL` ("sin hora ficticia"), `method = 'SYSTEM_CLOSURE'`.
   - Preserva intactos los registros de alumnos `PRESENT` y las exenciones oficiales `EXEMPT`.
4. **Cierre de Sesión y Contextos:**
   - Actualiza estado de la sesión a `CLOSED`, estableciendo `closed_by` y `closed_at`.
   - Incrementa versión de la sesión.
   - Marca el preview de cierre como `CONSUMED` con su `consumed_at`.
   - Cierra contextos de escaneo activos (`ended_at = now`) y cancela previews de escaneo pendientes (`CANCELLED`).
5. **Auditoría y Outbox:**
   - Emite un evento outbox `ClassroomAttendanceRecorded.v1` por cada ausencia generada con payload inmutable.
   - Emite un evento outbox `ClassroomSessionClosed.v1` con el resumen final de la sesión cerrada.
   - Inserta eventos de auditoría append-only `CLASSROOM_SESSION_CLOSED` y `CLASSROOM_ABSENCE_RECORDED`.
6. **Idempotencia:**
   - Soporte nativo de `Idempotency-Key` mediante `OperationService`, permitiendo reintentos seguros sin duplicación de eventos ni ausencias.

## Verificación y Pruebas
- Suite: `tests/integration/classroom-cla-09.test.ts`
- Resultado: **9/9 tests pasando (100% GREEN) en ~5.3s**
- Escenarios cubiertos:
  - `TC-CLA-09-P`:
    - Cierre atómico convirtiendo `PENDING` en `ABSENT` sin hora ficticia, preservando `PRESENT` y `EXEMPT`.
    - Soporte de `Idempotency-Key` con replay exacto y detección de conflicto ante cambio de payload.
    - Acceso autorizado para usuarios con rol `ADMIN` sobre sesiones de cualquier docente.
  - `TC-CLA-09-N`:
    - Rechazo ante nuevo registro ocurrido tras emitir el resumen (`CLOSE_PREVIEW_STALE` por desfasaje de versión).
    - Rechazo si el resumen de cierre ha caducado tras 60 segundos (`PREVIEW_EXPIRED`).
    - Rechazo si el resumen de cierre ya fue consumido previamente (`CLOSE_PREVIEW_STALE`).
    - Rechazo si el docente actor no es el propietario ni administrador (`ForbiddenError`).
    - Rechazo si el `closePreviewId` no existe (`NotFoundError`).
    - Rechazo si la sesión no existe (`NotFoundError`).
- Regresión cruzada rápida: `tests/integration/classroom-cla-08.test.ts` (11/11 tests pasando al 100% en ~6.3s).

## Adaptación: cierre sin faltas — 2026-11-05

El cierre manual conserva los resultados existentes y no inserta ausencia ni emite eventos individuales de falta para estudiantes sin presencia. El resumen guarda internamente una marca de la nueva política: un resumen anterior debe regenerarse para confirmar el cierre. Se revalidan el conjunto de estudiantes sin registro, conteos, escaneos pendientes e incidencias de aula. Los resultados históricos y el control de puerta no se modifican.

En PostgreSQL 18.6 temporal aislado: tres casos fallaron antes del ajuste (faltas al cerrar, resumen desactualizado y resumen histórico); después `classroom-cla-09.test.ts` pasó 13/13. Se verificaron además dos regresiones seleccionadas de T-CLA-08 tras cambiar el almacenamiento del resumen. La revisión independiente no identificó bloqueos nuevos; advirtió como riesgo preexistente una ventana en la creación concurrente de previews, que no fue probada ni modificada en esta tarea.

Pendiente: proyectar «No registrado» después del cierre en las consultas y adaptar correcciones, supervisión, familia y reportes. No se ejecutaron pruebas de maqueta ni suite global.
