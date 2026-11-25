# ST-08 — Personal, roles y asignaciones · Revisión 01 (`DEC-20` + `DEC-21`)

- **Tarea:** `T-UX-08-D` (Pantalla 3 de 6 consolidadas en `DEC-20` / `ADR-17`, absorbiendo `ST-08` Usuarios/roles/ámbitos + `ST-09` Docentes/tutores/reemplazos).
- **Prototipo local:** [public/design/st-08/index.html](../../public/design/st-08/index.html)
- **Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de pasar a `T-UX-08-I`).

## Qué resuelve esta revisión

1. **Ubicación en navegación administrativa:** vive bajo **Configuración → Personal y asignaciones** (junto a *Horarios y calendario*), preservando intactas las 5 secciones raíz aprobadas del lateral.
2. **Pestaña 1 — Cuentas, roles y ámbitos (`ST-08`):**
   - Directorio maestro-detalle del personal institucional (`Administrador`, `Docente`, `Personal de control`) con filtros por búsqueda, rol y estado (`Activas`, `Suspendidas`, `Invitaciones`).
   - Banda de **invitaciones pendientes de activación** (enlaces de un solo uso con vigencia de 72 h, copia de enlace y anulación).
   - Inspector lateral con **Acceso efectivo hoy** traducido a lenguaje operativo claro, lista de roles vigentes, concesiones de ámbito (`scope_grants`: `gate.scan`, `section.supervise`, `class.review_correction`, `report.export` sobre punto de puerta, turno, sección o colegio) diferenciando `Vigente`, `Vencido · no autoriza` y `Revocado`, y resumen cruzado de tutorías/suplencias.
   - Separación explícita respecto a familias: si una cuenta también es `Apoderado`, dirige los vínculos de menores hacia `Apoderados y vínculos (ST-10)`.
   - Diálogos completos con reglas reales del backend: invitación de 72 h, edición de roles/estado con motivo ≥10 caracteres + control optimista de versión (`expectedVersion`) + verificación **MFA requerida** para cambios de roles + cierre inmediato de sesiones al suspender, otorgamiento de ámbitos con fechas válidas y revocación inmediata auditada.
3. **Pestaña 2 — Tutorías y asignaciones de aula (`ST-09` + `DEC-21`):**
   - Explica en una línea la convivencia con `DEC-21`: cualquier docente activo puede iniciar un aula disponible del día (máximo una lista abierta a la vez), mientras que la designación de **Tutor titular único por sección** otorga prioridad en pizarra, supervisión de ambos controles y resolución de correcciones de aula (sin editar puerta).
   - Tabla de cobertura por sección anual (Primaria · Mañana y Secundaria · Tarde, con salón físico claramente marcado como informativo) filtrable por turno, secciones **Sin tutor titular**, secciones **Con suplencia** y búsqueda.
   - Asignación de **Tutor titular** (con bloqueo `409 Conflicto de tutoría` en vivo si ya existe tutor vigente solapado), **Primer registrador previsto** (con selector de días Lun–Vie) y **Suplente temporal** (con rango exacto de fechas), más revocación auditada.

## URLs directas para revisar (servidor local `127.0.0.1:47838`)

- [Vista principal — Cuentas y roles](http://127.0.0.1:47838/design/st-08/index.html)
- [Pestaña Tutorías y asignaciones de aula](http://127.0.0.1:47838/design/st-08/index.html?estado=tutorias)
- [Diálogo Invitar personal (72 h)](http://127.0.0.1:47838/design/st-08/index.html?estado=invitar)
- [Diálogo Otorgar ámbito de permiso](http://127.0.0.1:47838/design/st-08/index.html?estado=otorgar-ambito)
- [Conflicto de tutoría titular solapada (409)](http://127.0.0.1:47838/design/st-08/index.html?estado=conflicto-tutor)
- [Bloqueo por falta de MFA al editar roles (403)](http://127.0.0.1:47838/design/st-08/index.html?estado=sin-mfa)
- [Conflicto de edición concurrente de cuenta (409)](http://127.0.0.1:47838/design/st-08/index.html?estado=conflicto-version)
- [Cuenta suspendida (sesiones revocadas)](http://127.0.0.1:47838/design/st-08/index.html?estado=cuenta-suspendida)
- [Ámbito vencido en control de puerta](http://127.0.0.1:47838/design/st-08/index.html?estado=grant-vencido)
- [Sin permisos de administración (403)](http://127.0.0.1:47838/design/st-08/index.html?estado=sin-permisos)
- [Estado vacío inicial](http://127.0.0.1:47838/design/st-08/index.html?estado=vacio)
- [Error de carga recuperable](http://127.0.0.1:47838/design/st-08/index.html?estado=error)
