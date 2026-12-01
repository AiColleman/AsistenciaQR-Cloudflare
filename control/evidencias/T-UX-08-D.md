# Evidencia — T-UX-08-D · Diseño de Personal del colegio (ST-08 · DEC-20 + DEC-21 + DEC-22)

**Estado:** DONE (Revisión 02 aprobada explícitamente por el propietario el 2026-11-25: «aprobado implemntlo»).

## Entregables preparados
- Prototipo local interactivo (Revisión 02): [`public/design/st-08/index.html`](../../public/design/st-08/index.html), [`styles.css`](../../public/design/st-08/styles.css), [`prototype.js`](../../public/design/st-08/prototype.js).
- Brief vigente (Revisión 02): [`design/ST-08/revision-02.md`](../../design/ST-08/revision-02.md) (y antecedente [`revision-01.md`](../../design/ST-08/revision-01.md)).
- Decisión arquitectónica registrada: [`docs/adr/ADR-19.md`](../../docs/adr/ADR-19.md) (`DEC-22`), [`docs/adr/00_indice.md`](../../docs/adr/00_indice.md) y [`control/decisiones_y_configuracion.md`](../../control/decisiones_y_configuracion.md).
- Seguimiento ODD: [`odd/tasks/st-08-personal-asignaciones.md`](../../odd/tasks/st-08-personal-asignaciones.md).

## Alcance cubierto (Revisión 02 · `DEC-22`)
- **Una sola vista limpia (`Personal del colegio`):** elimina por completo la pestaña de tutorías/suplencias (`ST-09`) y el botón/diálogo de «Otorgar ámbito» con fechas manuales.
- **Tres roles claros de personal:** `Administrador`, `Docente` y `Control de puerta`, con nombres ficticios naturales de adultos (sin numeración artificial ni datos de menores), alta manual por invitación de un solo uso (72 h), inspector lateral con «Qué puede hacer al ingresar», edición de rol/estado con motivo ≥10 caracteres, verificación MFA requerida (`403`), control optimista de versión (`409`) y suspensión inmediata con cierre de sesiones.
- **Impacto backend documentado para `T-UX-08-I` (`DEC-22`):** en la integración se actualizarán `GateService`, `gate_http.ts` y `WorkspaceService` para que un `CONTROL_STAFF` activo reciba y opere automáticamente la puerta del día sin `scope_grants` manuales (en línea con `TEACHER` en aula bajo `DEC-21`).

## Comprobaciones realizadas
- `node --check public/design/st-08/prototype.js` — **PASS**.
- Verificación estática de IDs DOM HTML/JS y respuesta HTTP 200 en `http://127.0.0.1:47838/design/st-08/index.html`.
- Pruebas de frontend, builds y navegador automático **no ejecutadas** por instrucción permanente del propietario.

## Revisión de E3 · 2026-12-01

El propietario aprobó el [prototipo de Personal del colegio en Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=226-549) con «integralo». La revisión conserva la barra lateral de Administración e incorpora filtros de personal, diálogos centrados, Operación del día y confirmación de guardado. Estado **DONE**.
