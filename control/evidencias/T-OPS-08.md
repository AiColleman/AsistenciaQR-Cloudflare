# Evidencia de Implementación: T-OPS-08 (RF-OPS-08)

## Datos de la Tarea
- **ID:** T-OPS-08
- **Requisito:** RF-OPS-08 (Restauración y reconciliación)
- **Operaciones:** `executeRestoreRehearsal`, `preventReplayAfterRestore`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/restore.ts` (`RestoreStatusSchema`, `RestoreRehearsalInputSchema`, `RestoreRehearsalChecksSchema`, `RestoreRehearsalCountsSchema`, `RestoreRehearsalResultSchema`)
- **Módulos:**
  - `db/migrations/041_restore_rehearsals_schema.sql` (migración de tabla `app.restore_rehearsals` con constraints, RLS, permisos e índices)
  - `db/migrations/041_restore_rehearsals_schema.down.sql` (rollback de migración 041)
  - `src/server/contracts/dtos/restore.ts` (contratos formales de ensayo de restauración, integridad y reconciliación)
  - `src/server/operations/backup_service.ts` (almacenamiento secundario y serialización canónica `canonicalJson`)
  - `src/server/operations/restore_service.ts` (servicio de restauración en entorno aislado con envíos deshabilitados, verificación de controles/vínculos/artefactos y bloqueo de replay de asistencia e invitaciones)
  - `tests/integration/restore-ops-08.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `9ea7f38`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 65 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`, 12 de `T-OPS-06`, 10 de `T-OPS-07`)
- **Pruebas implementadas en esta tarea:** 7 pruebas (1 positiva `TC-OPS-08-P`, 6 negativas y de seguridad `TC-OPS-08-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-08:** 72 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (7/7 passing en 2.25s)

## Comportamiento Implementado
1. **Ensayo de Restauración en Entorno Aislado (TC-OPS-08-P):**
   - **Criterio de aceptación positivo obligatorio:** «Ensayo recupera ambos controles, vínculos y artefactos».
   - `executeRestoreRehearsal` recupera y audita:
     - Ambos controles de asistencia: Puerta (`gate_entries`) y Aula (`class_results`).
     - Vínculos familiares: Relaciones estudiante-apoderado (`guardian_student_links`).
     - Artefactos: Fotografías privadas de alumnos (`student_photos`) y credenciales/carnets QR (`student_qr_credentials`).
     - Sesiones y cierres de aula (`class_sessions`).
   - Verifica la integridad criptográfica del manifest (`manifestChecksumValid`), de la base de datos relacional (`databaseIntegrity`) y del storage manifest (`storageIntegrity`).
   - Documenta de forma inmutable el punto recuperado objetivo (`recoveryPointAt`) y la fecha/hora de restauración (`restoredAt`).
   - Registra el ensayo en `app.restore_rehearsals` y la auditoría inmutable en `app.audit_events` como `RESTORE_REHEARSAL_COMPLETED`.

2. **Invariantes de Aislamiento y Envíos Deshabilitados (TC-OPS-08-N):**
   - Si se intenta ejecutar una restauración con `externalDeliveriesDisabled: false`, se rechaza de inmediato con `ValidationError`.
   - Si se intenta ejecutar una restauración directamente en `PRODUCTION` sin entorno aislado, se rechaza de inmediato con `ValidationError`.
   - Usuarios sin permisos administrativos (docentes `TEACHER`, apoderados `GUARDIAN`) son rechazados con `ForbiddenError`.

3. **Prevención de Replay de Historial de Asistencia e Invitaciones Antiguas (TC-OPS-08-N):**
   - **Invariante negativo obligatorio:** «Replay tras restore no despacha historial de asistencia ni invitaciones antiguas».
   - **Invitaciones antiguas:** Durante la reconciliación del ensayo, todas las invitaciones preexistentes con fecha anterior o igual al punto recuperado son expiradas/desactivadas (`consumed_at` e invalidación forzada de `expires_at`), impidiendo su utilización posterior o replay.
   - **Asistencia histórica:** `preventReplayAfterRestore` aplica la política de corte `deliveryEnabledFrom` a partir del punto recuperado y mantiene la restricción de Fase 1. Cualquier intento de despachar o reprocesar eventos de asistencia históricos pasados genera **0 llamadas a redes externas**, retornando `DISABLED_IN_PHASE1` o `REJECTED`.

4. **Integridad Criptográfica y Descifrado AES-256-GCM:**
   - Descifra el paquete desde el destino secundario (`ISOLATED_SECONDARY_STORAGE`).
   - Si la clave KMS o el tag de autenticación son erróneos o el paquete fue alterado, la operación falla de forma segura con `ValidationError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/restore-ops-08.test.ts`
- **Resultados:** 7 tests ejecutados, 7 exitosos (100% GREEN) en 2.25s sobre PostgreSQL 18.6 real:
  - `TC-OPS-08-P`: Ejecuta exitosamente el ensayo de restauración aislada verificando puerta, aula, vínculos y artefactos.
  - `TC-OPS-08-N`: Falla con ValidationError si se intenta restaurar con envíos externos habilitados.
  - `TC-OPS-08-N`: Falla con ValidationError si se intenta restaurar directamente en PRODUCTION sin entorno aislado.
  - `TC-OPS-08-N`: Rechaza con ForbiddenError si un docente o apoderado intenta ejecutar el ensayo de restauración.
  - `TC-OPS-08-N`: Invalida invitaciones antiguas preexistentes para prevenir replay tras restore.
  - `TC-OPS-08-N`: Garantiza que replay tras restore no despacha asistencia a red externa (0 llamadas, DISABLED o REJECTED).
  - `TC-OPS-08-N`: Falla con ValidationError si el respaldo tiene manifest o clave de descifrado incorrecta.

## Estado Final y Trazabilidad
- **Requisito RF-OPS-08:** CUMPLIDO AL 100%.
- **Siguiente Tarea Elegible:** `T-OPS-09` (Monitoreo y contingencia, RF-OPS-09).
