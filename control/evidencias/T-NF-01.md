# Evidencia de Implementación: T-NF-01 (RNF-01)

## Datos de la Tarea
- **ID:** T-NF-01
- **Requisito:** RNF-01 (Integridad y concurrencia)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `startClassSession`, `confirmGate`, `confirmClass`, `previewClassClose`, `closeClassSession`
- **Módulos y Restricciones:**
  - `tests/integration/concurrency-integrity-nf-01.test.ts` (suite de verificación TDD de concurrencia e integridad en PostgreSQL 18.6 real)
  - `app.class_sessions` (`uq_class_sessions_school_section_day`, bloqueo `FOR UPDATE`, transición a `OPEN` y `CLOSED`)
  - `app.class_roster` (`uq_class_roster_session_student`, inmutabilidad del padrón)
  - `app.gate_entries` (`idx_gate_entries_unique_active_day_student`, unicidad de ingreso activo en jornada)
  - `app.class_results` (`idx_class_results_unique_active_session_student`, atomicidad estricta y rollback sin ausencias huérfanas)
- **Commit:** `86fd368`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas implementadas en esta tarea:** 5 pruebas (3 positivas `TC-RNF-01-P`, 2 negativas de fallo obligatorio `TC-RNF-01-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-01:** 5 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (5/5 passing en 5.80s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Carreras concurrentes de inicio de sesión de aula (TC-RNF-01-P-01):**
   - Ejecución simultánea con `Promise.allSettled` de `startClassSession` entre dos docentes autorizados (titular vs sustituto) sobre la misma sesión planificada.
   - Exactamente 1 petición triunfa adquiriendo titularidad (`state = 'OPEN'`, `owner_id` asignado, `ownership_version = 1`, `version = 2`).
   - La segunda petición es rechazada con `ConflictError` (`'SESSION_ALREADY_OPEN'`).
   - Comprobación en base de datos real: la fila en `app.class_sessions` tiene un único dueño, y el padrón de alumnos `app.class_roster` no sufre duplicación ni corrupción.

2. **Doble escaneo concurrente del mismo estudiante en distintas puertas (TC-RNF-01-P-02):**
   - Dos operadores de puerta escanean simultáneamente al mismo estudiante en puntos físicos de acceso independientes (`PTA-NORTE` y `PTA-SUR`) para la misma jornada.
   - Ambas peticiones ejecutan `confirmGate` en paralelo.
   - Exactamente una de las peticiones es confirmada con éxito con `status = 'ACTIVE'`.
   - La segunda es rechazada con `ConflictError` (`'ALREADY_REGISTERED'`).
   - Comprobación en base de datos real: en `app.gate_entries`, existe exactamente un único registro activo para el estudiante en esa jornada escolar, impidiendo dobles asistencias.

3. **Concurrencia de confirmación de asistencia en aula vs cierre atómico (TC-RNF-01-P-03):**
   - Regla crítica normada (docs/06 y docs/12): `previewClassClose` es estrictamente bloqueado con `ConflictError` (`'PENDING_SCAN_PREVIEW'`) mientras exista una vista previa de escaneo en estado `PENDING`.
   - Al confirmar el registro de presencia y generar el resumen de cierre (`previewClassClose`), la sesión se cierra atómicamente con `closeClassSession`.
   - Bloqueo `FOR UPDATE` en `app.class_sessions` serializa las operaciones y previene condiciones de carrera.
   - Cualquier intento posterior de confirmación de asistencia sobre la sesión finalizada es rechazado limpiamente con `ConflictError` (`'SESSION_CLOSED'`).
   - Comprobación en base de datos real: se preservan exactamente los presentes (`PRESENT`, método `MANUAL`), mientras que los pendientes se convierten en faltas (`ABSENT`, método `SYSTEM_CLOSURE`) sin registrar horas ficticias de llegada.

4. **Negativo obligatorio — Cero mocks en transacciones y rechazo de cierre parcial (TC-RNF-01-N-01):**
   - Prohibido el uso de mocks para certificar transacciones en PostgreSQL real.
   - Se ejecuta una transacción de cierre simulando un fallo forzado antes del `COMMIT`.
   - Se comprueba en PostgreSQL que la llamada a `ROLLBACK` restituye el estado íntegro:
     - `app.class_sessions.state` permanece estrictamente en `'OPEN'`.
     - 0 ausencias huérfanas en `app.class_results`.
     - `app.close_previews.state` permanece en `'PENDING'` (no queda falsamente consumido).
     - 0 eventos generados en `app.outbox_events`.
   - Demuestra que el sistema nunca acepta cierres parciales ni deja estados inconsistentes.

5. **Restricciones de unicidad directas en motor DB (TC-RNF-01-N-02):**
   - Comprobación de que las restricciones SQL de base de datos impiden escrituras duplicadas incluso ante evasión de la capa de servicio:
     - `uq_class_sessions_school_section_day`: rechaza dos sesiones para la misma sección y día lectivo.
     - `uq_gate_days_school_date_shift`: rechaza dos jornadas de puerta para la misma fecha y turno.
     - `uq_class_roster_session_student`: rechaza duplicar un alumno en el padrón de la sesión.

## Trazabilidad y Archivos
- `tests/integration/concurrency-integrity-nf-01.test.ts`
- `src/server/classroom/classroom_service.ts`
- `src/server/gate/gate_service.ts`
- `db/migrations/024_gate_entries_schema.sql`
- `db/migrations/027_class_sessions_schema.sql`
- `db/migrations/032_class_results_schema.sql`
- `odd/tasks/calidad-no-funcionales-v3.md`

## Próxima Tarea Elegible
- `T-NF-02` — Seguridad por objeto (`RNF-02`): Probar matriz rol×acción×ámbito×vigencia en API/archivos/jobs.
