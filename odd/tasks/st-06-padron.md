# ST-06 — Padrón de estudiantes

Tarea: T-UX-06-D. Ruta ODD directa para revisión de diseño.

## Especificación

- S1 · DEC-19. El colegio administra la matrícula oficial. El padrón de asistencia se importa por año y sección.
- S2 · El administrador puede desactivar alumnos del padrón desde su ficha en ST-05. Conserva el historial y deja auditoría.
- S3 · La pantalla 06 ofrece consulta del padrón y entrada a ST-07. La propuesta reutiliza el marco aprobado y parte vacía.

## Estado

- T-UX-06-D · DONE · [Revisión 02](../../design/ST-06/revision-02.md) aprobada el 2026-11-23 («lo apruebo adelante lo que sigue»), commit `c79917f`. Evidencia en [T-UX-06-D](../../control/evidencias/T-UX-06-D.md).
- T-STU-03 · DONE · Adaptación DEC-19 verificada en PostgreSQL e independiente, commit `e94ea7f`. Evidencia en [T-STU-03](../../control/evidencias/T-STU-03.md).
- T-UX-06-I · REVIEW · Integración de `GET /api/v1/roster` y vista *Padrón de estudiantes* en `/workspace → Estudiantes`, con enlace a ficha ST-05 y aviso honesto hacia ST-07. Pendiente valoración visual del propietario (sin pruebas de frontend ni teclado manual por instrucción del 2026-11-23). Evidencia en [T-UX-06-I](../../control/evidencias/T-UX-06-I.md).

## Log

- L1 — Aprobación del propietario (2026-11-23): «lo apruebo adelante lo que sigue». Cierre de T-UX-06-D (`c79917f`) antes de iniciar T-STU-03.
- L2 — Instrucción del propietario (2026-11-23): «pruebas de frontend no se debe de correr». Guardada en AGENTS.md, design/frontend-decisions.md y Engram (`#1157`).
- L3 — T-STU-03 cerrada en `e94ea7f` tras corregir 3 hallazgos del verificador independiente en PostgreSQL y revalidación PASS.
- L4 — T-UX-06-I integrada (`GET /api/v1/roster` + `public/workspace/roster.js` / `roster.css` dentro de `Estudiantes`), `student-http.test.ts` 6/6 PASS, sintaxis JS y `typecheck` PASS. Queda en REVIEW para revisión visual del propietario.
