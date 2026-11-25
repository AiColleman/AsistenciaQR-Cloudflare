# ST-08 — Personal del colegio (`DEC-20` + `DEC-21` + `DEC-22`)

Tareas: `T-UX-08-D` (`DONE`, `93d5cfd`) → `T-UX-08-I` (`DONE`, migración `050`, backend `DEC-22` en `WorkspaceService`/`AuthService`, 4 rutas `/api/v1/staff/*`, vista integrada en `/workspace`, 66/66 pruebas backend + `typecheck` + verificación independiente de seguridad Pass 3 `PASS`).

## Specs

- S1 · `RF-IAM-02` / `RF-IAM-03` / `RF-IAM-04` + `DEC-20` + `DEC-22`: gestión simplificada de personal del colegio en una sola vista (`Personal del colegio`) bajo `Configuración`, con alta manual por invitación de un solo uso (TTL 72 h), solo 3 roles de personal (`ADMIN`, `TEACHER`, `CONTROL_STAFF`), sin pestaña de tutorías/suplencias (`ST-09` retirada) y sin asignación manual de ámbitos/grants con fechas. Edición auditada de roles/estado con `expectedVersion`, motivo ≥10 caracteres, verificación MFA requerida para modificar roles y cierre inmediato de sesiones (`session_epoch`) al suspender cuenta.
- S2 · Backend operativo automático por rol activo (`DEC-22` / `ADR-19`):
  - Cualquier cuenta activa con rol **`CONTROL_STAFF`** vigente en el colegio obtiene y opera automáticamente la puerta del día (puntos de puerta y turnos activos del colegio) sin requerir `scope_grants` manuales (`WorkspaceService`, `GateService`, `gate_http.ts`).
  - Cualquier cuenta activa con rol **`TEACHER`** vigente en el colegio obtiene y opera automáticamente las secciones disponibles del día en aula (`DEC-21`, máx. 1 abierta simultánea) sin requerir `section_staff_assignments` ni `scope_grants`.
  - Suspender la cuenta o retirar el rol revoca el acceso de inmediato en el servidor (`session_epoch`).
- S3 · Estándar visual del propietario (`design/frontend-decisions.md`): identidad I.E.P. María Parado de Bellido, paleta borgoña/marfil/durazno, `Fraunces` + `Inter`, números tabulares, nombres ficticios naturales de adultos (sin numeración artificial «Titular 01/02» ni datos reales de menores), cero textos meta, separación hacia `Apoderados y vínculos (ST-10)` y cero pruebas de frontend o navegador automático.

## Tasks

- [x] `T-UX-08-D` · S1, S3 · Inline · Revisión 02 aprobada explícitamente por el propietario el 2026-11-25 («aprobado implemntlo», commit `93d5cfd`) junto con `DEC-22` (`docs/adr/ADR-19.md`). Evidencia en `control/evidencias/T-UX-08-D.md`.
- [x] `T-UX-08-I` · S1-S3 · Inline + verificador independiente de seguridad (`faced395-f730-4c59-a6bf-cadf47051d81`, Pass 3 `PASS`) · Migración `050`, backend `DEC-22` en `WorkspaceService`/`AuthService`, API `/api/v1/staff/*` y vista integrada en `/workspace` (`DONE`). Evidencia en `control/evidencias/T-UX-08-I.md`.

## Log

- L1 — Autorización del propietario (2026-11-25): «si adelante» para iniciar `T-UX-08-D` (Pantalla 3 de 6 `DEC-20`). Preparada Revisión 01 en `public/design/st-08/`.
- L2 — Decisión `DEC-22` del propietario (2026-11-25): «mantenemos la 1, todavia y que no haya eso de tutor de seccion es mas confuso solo debe existir rol de docente , ya el tutor puede solicitar al administrador las estadisticas o excel o nose que me recomiendas, nose porque sale tambien tutor 1 turtor 2, etc» / «el sitema diariamente debe ya soltar toda la configuración no debe haber la necisdad de que el el ppersonal de puerta o docente tenga que hacer es configuraciones, el solo escoge la fecha y le da iniciar» / «si eso tmbien debe verse en el backend». Registrada `DEC-22` en `docs/adr/ADR-19.md` y preparada Revisión 02 simplificada de `ST-08`.
- L3 — Aprobación e implementación autorizada (2026-11-25): «aprobado implemntlo». Se cerró `T-UX-08-D` como `DONE` en `93d5cfd` y se inició `T-UX-08-I`.
- L4 — Cierre `T-UX-08-I` (2026-11-25): migración `050` ensayada `down`/`up`, 66/66 pruebas enfocadas de backend PASS (10/10 archivos), `npm run typecheck` PASS, `node --check` PASS, verificación independiente de seguridad Pass 3 `PASS` (7 hallazgos Pass 1 + regresión `R1` resueltos). Cerrada directamente en `DONE` conforme a la regla permanente del propietario del 2026-11-24.
