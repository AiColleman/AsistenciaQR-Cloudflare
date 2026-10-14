# Tareas de Control de Ingreso y Puerta v3 — Sistema de Asistencia Escolar

**Feature:** Control de Ingreso y Puerta v3 (`control-ingreso-puerta-v3`)  
**Fecha de inicio:** 2026-10-13  
**Estado general:** COMPLETED (7/7 tareas completadas)  
**Modo TDD:** ON (Vitest + PostgreSQL 18.6 real; reporte continuo de 4 métricas)  
**Ruta de implementación:** Direct / Organic Driven Development  

## Objetivo
Implementar el subsistema de control de ingreso y puerta independiente, garantizando registro ordenado de llegadas por turno escolar (mañana / tarde), padrón esperado fijado en snapshot inmutable, prevención de registros en días no lectivos o turnos ajenos, flujo seguro de escaneo QR (contexto, preview con TTL de 30s y confirmación atómica), ingreso manual con justificación obligatoria, cierre general y gestión de contingencias/excepciones auditadas.

## Restricciones y Reglas No Negociables
- **Independencia absoluta de puerta y aula:** No se exige ni fabrica el registro del otro; falta de registro en puerta es `NO_ENTRY`, nunca ausencia automática de aula (`ABSENT`).
- **Turnos escolares reales:** Primaria mañana / secundaria tarde con horarios reales configurables; turnos mañana y tarde tienen controles y padrones propios.
- **Unicidad de ingreso ordinario:** Máximo un ingreso ordinario por `(school_id, student_id, school_day, shift_id)`; cinco dispositivos concurrentes no crean cinco ingresos.
- **Preview y confirmación:** El escaneo genera preview temporal (TTL 30s) congelado; éxito visible solo después de la confirmación atómica en BD.
- **Tokens opacos:** El QR transmite un token opaco mediante POST; el servidor verifica vigencia de credencial activa y matrícula.
- **Padrón esperado (Snapshot):** Padrón fijado inmutable por jornada de puerta; exenciones y suspensiones respetadas según calendario.
- **Trazabilidad inmutable:** Append-only en `app.audit_events` y registros de auditoría.
- **Sin datos reales de menores:** Fixtures sintéticos estrictos en pruebas y código.
- **Avance estrictamente tarea por tarea:** Prohibido agrupar tareas o avanzar en paralelo.

## Lista de Tareas

- [x] **T-GAT-01**: Jornadas y padrón de puerta (RF-GAT-01)
  - *Alcance:* Creación de tablas de puerta (`gate_points`, `gate_days`, `gate_expected`), generación de jornada por turno y fecha lectiva con snapshot esperado de matriculados activos, exenciones y validación de días lectivos según calendario.
  - *Criterio de aceptación:* TC-GAT-01-P (turnos mañana/tarde tienen controles propios y padrón esperado fijado) y TC-GAT-01-N (día no lectivo o matrícula de otro turno no genera jornada/ingreso ordinario; aislamiento y permisos).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-01.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-01.md).

- [x] **T-GAT-02**: Contexto de escaneo general (RF-GAT-02)
  - *Alcance:* Apertura de contexto autenticado de escaneo con cámara, punto físico y turno autorizado (`scan_contexts`).
  - *Criterio de aceptación:* TC-GAT-02-P / TC-GAT-02-N.
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-02.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-02.md).

- [x] **T-GAT-03**: Preview de ingreso (RF-GAT-03)
  - *Alcance:* Generación de ficha mínima temporal congelada (30s) al escanear QR (`scan_previews`), verificación de carnet activo, pertenencia a turno lectivo, foto privada firmada y protección estricta contra solapamiento. Operaciones `previewQr`, `cancelPreview`.
  - *Criterio de aceptación:* TC-GAT-03-P (QR válido muestra alumno correcto con foto hasta confirmar/cancelar) / TC-GAT-03-N (QR desconocido o segundo carnet no reemplaza ficha pendiente; rechazo por turno o credencial revocada).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-03.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-03.md).

- [x] **T-GAT-04**: Confirmación de ingreso (RF-GAT-04)
  - *Alcance:* Confirmación atómica transaccional de ingreso ordinario (`gate_entries`), cálculo de puntualidad por servidor, consumo de preview, emisión de evento outbox e idempotencia total. Operaciones `confirmGate`, `listGateEntries`, `getGateEntry`.
  - *Criterio de aceptación:* TC-GAT-04-P (confirmación válida conserva hora observada y devuelve éxito tras commit) / TC-GAT-04-N (rechazo por preview expirado, credencial revocada entre preview y confirmación, turno incorrecto o entrada duplicada).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-04.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-04.md).

- [x] **T-GAT-05**: Ingreso manual controlado (RF-GAT-05)
  - *Alcance:* Registro de ingreso sin carnet para estudiantes identificados dentro del ámbito del turno lectivo (`app.gate_expected`), búsqueda por ámbito (`searchExpectedStudents`), verificación obligatoria de identidad (`identityVerified: true`), motivo registrado (`reason`), congelamiento de ficha temporal con foto firmada y confirmación transaccional con método `'MANUAL'` y responsable auditado.
  - *Criterio de aceptación:* TC-GAT-05-P (sin carnet registra método MANUAL y responsable tras verificación explícita) / TC-GAT-05-N (identidad dudosa `identityVerified: false`, motivo insuficiente, alumno ajeno al turno lectivo o duplicado no se confirman ordinariamente).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-05.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-05.md).

- [x] **T-GAT-06**: Cierre y calidad de puerta (RF-GAT-06)
  - *Alcance:* Transición del estado de la jornada `OPEN` -> `CLOSING` -> `CLOSED`, expiración forzosa de previews pendientes, cierre de contextos activos, cálculo dinámico y aislamiento estricto de `NO_ENTRY` sin fabricar ausencias automáticas de aula (`ABSENT`), evaluación de calidad de jornada (`quality_status`: `NORMAL` o `REQUIRES_REVIEW` ante caída general/incidente sin conclusiones falsas), y ejecución idempotente vía job programado `runInternalJob('gate-closure')`.
  - *Criterio de aceptación:* TC-GAT-06-P (cierre por horario o manual expira previews, calcula NO_ENTRY en padrón esperado, job repetido cierra una vez y no crea ausencias de aula) / TC-GAT-06-N (caída general marca REQUIRES_REVIEW sin conclusiones falsas; usuario no administrativo no invoca scheduler interno).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-06.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-06.md).

- [x] **T-GAT-07**: Ingreso excepcional y contingencia (RF-GAT-07)
  - *Alcance:* Ingreso extemporáneo tras cierre de jornada y registro auditado de contingencias (`requestCorrection`, `decideCorrection`), prohibición de auto-aprobación, decisión exclusiva por `ADMIN` para contexto puerta, conservación de hora declarada y fecha de aprobación, y aislamiento estricto respecto al aula.
  - *Criterio de aceptación:* TC-GAT-07-P (ingreso aprobado conserva hora declarada y fecha de aprobación en app.gate_entries con method EXCEPTIONAL) / TC-GAT-07-N (personal de control no aprueba su propia solicitud ni altera aula; rechazo si no es ADMIN).
  - *Estado:* DONE. Evidencia en [control/evidencias/T-GAT-07.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-GAT-07.md).

## Progreso y Cierre
- 2026-10-13: Creación de documento de tracking ODD para Bloque 06 Control de Ingreso y Puerta e inicio de T-GAT-01.
- 2026-10-13: T-GAT-01 implementada y verificada (8 tests pasando en suite tests/integration/gate-gat-01.test.ts, 210 tests acumulados en 25 suites). Estado: DONE.
- 2026-10-14: T-GAT-02 implementada y verificada (8 tests pasando en suite tests/integration/gate-gat-02.test.ts, 218 tests acumulados en 26 suites). Estado: DONE.
- 2026-10-14: T-GAT-03 implementada y verificada (10 tests pasando en suite tests/integration/gate-gat-03.test.ts, 228 tests acumulados en 27 suites). Estado: DONE.
- 2026-10-14: T-GAT-04 implementada y verificada (10 tests pasando en suite tests/integration/gate-gat-04.test.ts, 238 tests acumulados en 28 suites). Estado: DONE.
- 2026-10-14: T-GAT-05 implementada y verificada (11 tests pasando en suite tests/integration/gate-gat-05.test.ts, 249 tests acumulados en 29 suites). Estado: DONE.
- 2026-10-14: T-GAT-06 implementada y verificada (7 tests pasando en suite tests/integration/gate-gat-06.test.ts, 256 tests acumulados en 30 suites). Estado: DONE.
- 2026-10-14: T-GAT-07 implementada y verificada (7 tests pasando en suite tests/integration/gate-gat-07.test.ts, 263 tests acumulados en 31 suites). Bloque 06 Puerta 100% completado. Estado: DONE.
