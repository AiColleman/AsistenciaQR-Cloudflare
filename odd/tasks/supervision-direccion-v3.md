# Tareas de Supervisión y Dirección v3 — Sistema de Asistencia Escolar

**Feature:** Supervisión y Dirección v3 (`supervision-direccion-v3`)
**Fecha de inicio:** 2026-10-14
**Estado general:** IN_PROGRESS (3/5 tareas completadas)

## Specs
- **S1:** "Consultar puerta y sesiones por fecha/nivel/turno/sección con calidad y avance."
- **S2:** "ADMIN detecta pendientes y responsables reales."
- **S3:** "Error de consulta no muestra cero ausentes como resultado válido."
- **S4:** "Consultar ambos controles, cierres e historial de su sección asignada."
- **S5:** "Tutor ve quién inició/cerró cada fecha sin editar puerta."
- **S6:** "Asignación revocada elimina acceso a secciones aunque sesión web siga abierta."
- **S7:** "Comparar estados/versiones concluidos y generar casos internos idempotentes."
- **S8:** "ENTRY+ABSENT cerrado genera revisión sin acusar conducta."
- **S9:** "Aula pendiente o calidad en revisión no produce falsa discrepancia definitiva."
- **S10:** "Asignar, investigar, resolver/descartar y referenciar correcciones."
- **S11:** "Resolución conserva motivo y cambios de fuente asociados."
- **S12:** "Cerrar caso no inventa una asistencia faltante ni modifica ambos controles."
- **S13:** "Mostrar apertura, registros, transferencias, cierres/reaperturas y correcciones."
- **S14:** "Se identifica dueño real y autor de cada cambio."
- **S15:** "Cambio de nombre/rol actual no elimina identidad histórica de responsables."

## Tasks

| ID | Specs | Ruta | Estado | Commit/evidencia |
|---|---|---|---|---|
| T-SUP-01 | S1–S3 | inline | [x] DONE | `badc872`; [control/evidencias/T-SUP-01.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-01.md) |
| T-SUP-02 | S4–S6 | inline | [x] DONE | `00a3192`; [control/evidencias/T-SUP-02.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-02.md) |
| T-SUP-03 | S7–S9 | inline | [x] DONE | `402feb2`; [control/evidencias/T-SUP-03.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-03.md) |
| T-SUP-04 | S10–S12 | inline | [ ] PENDING | — |
| T-SUP-05 | S13–S15 | inline | [ ] PENDING | — |

## Lista de Tareas
- [x] **T-SUP-01**: Panel general por contexto (RF-SUP-01) — S1-S3 — Commit: `badc872` — Evidencia: [control/evidencias/T-SUP-01.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-01.md)
- [x] **T-SUP-02**: Supervisión del tutor y doble control (RF-SUP-02) — S4-S6 — Commit: `00a3192` — Evidencia: [control/evidencias/T-SUP-02.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-02.md)
- [x] **T-SUP-03**: Detección de discrepancias (RF-SUP-03) — S7-S9 — Commit: `402feb2` — Evidencia: [control/evidencias/T-SUP-03.md](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/control/evidencias/T-SUP-03.md)
- [ ] **T-SUP-04**: Gestión de discrepancias (RF-SUP-04) — S10-S12 — PENDING
- [ ] **T-SUP-05**: Historial de responsables (RF-SUP-05) — S13-S15 — PENDING

## Log
- L1: "EENTONCES CINTINUA CON EL SIGUIENTE BLOQUE" (autorización del usuario para avanzar con el siguiente bloque).
- L2: T-SUP-01 completada y verificada (commit badc872). 10/10 pruebas pasando en supervision-sup-01.test.ts. S1, S2, S3 cumplidos.
- L3: T-SUP-02 completada y verificada bajo ciclo TDD (commit 00a3192). 6/6 pruebas pasando en supervision-sup-02.test.ts. S4, S5, S6 cumplidos.
- L4: T-SUP-03 completada y verificada bajo ciclo TDD (commit 402feb2). 7/7 pruebas pasando en supervision-sup-03.test.ts. S7, S8, S9 cumplidos.
