# ST-08 — Personal del colegio · Revisión 02 (`DEC-20` + `DEC-21` + `DEC-22`)

- **Tarea:** `T-UX-08-D` (Pantalla 3 de 6 consolidadas en `DEC-20`, simplificada por `DEC-22` / [`ADR-19`](../../docs/adr/ADR-19.md)).
- **Prototipo local:** [public/design/st-08/index.html](../../public/design/st-08/index.html)
- **Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de pasar a `T-UX-08-I`).

## Cambios aplicados en Revisión 02 (`DEC-22`)

1. **Una sola vista limpia (`Personal del colegio`):** se eliminó por completo la pestaña de *Tutorías, Primer registrador y Suplencias* (`ST-09`) y el botón *Otorgar ámbito* con fechas por persona.
2. **Solo 3 roles de personal claros:** **`Administrador`**, **`Docente`** y **`Control de puerta`** (sin «Tutor 1 / Tutor 2» ni sub-cargos; nombres ficticios naturales de adultos, cero menores).
3. **Operación diaria automática por rol activo:** la ficha lateral muestra en lenguaje claro qué sucede al ingresar:
   - **`Docente` activo:** al entrar ve automáticamente las secciones disponibles del día listas para pulsar *Iniciar* (máx. 1 abierta a la vez).
   - **`Control de puerta` activo:** al entrar ve automáticamente la puerta del día configurada por el colegio lista para pulsar *Iniciar*.
   - **`Administrador` activo:** configura horarios/padrón/personal, supervisa en vivo, aprueba justificaciones y descarga reportes Excel/PDF.
   - *(Esta regla también se reflejará en backend durante `T-UX-08-I` en `GateService` / `WorkspaceService` para que `CONTROL_STAFF` opere sin `scope_grants` manuales).*
4. **Alta manual por invitación (opción 1 confirmada):** enlace de un solo uso válido 72 h, con copia rápida y anulación, más edición auditada de rol/estado (con verificación MFA requerida y cierre inmediato de sesiones al suspender).

## Links directos para revisar (servidor local `127.0.0.1:47838`)

- [Vista principal — Personal del colegio](http://127.0.0.1:47838/design/st-08/index.html)
- [Diálogo: Invitar personal (72 h)](http://127.0.0.1:47838/design/st-08/index.html?estado=invitar)
- [Diálogo: Editar rol o estado](http://127.0.0.1:47838/design/st-08/index.html?estado=editar)
- [Bloqueo sin MFA al cambiar rol (403)](http://127.0.0.1:47838/design/st-08/index.html?estado=sin-mfa)
- [Conflicto de edición concurrente (409)](http://127.0.0.1:47838/design/st-08/index.html?estado=conflicto-version)
- [Cuenta suspendida (sesiones cerradas)](http://127.0.0.1:47838/design/st-08/index.html?estado=cuenta-suspendida)
- [Sin permisos de administración (403)](http://127.0.0.1:47838/design/st-08/index.html?estado=sin-permisos)
- [Estado vacío inicial](http://127.0.0.1:47838/design/st-08/index.html?estado=vacio)
- [Error de carga recuperable](http://127.0.0.1:47838/design/st-08/index.html?estado=error)
