# ST-15 — Asistencia en aula unificada (DEC-17, DEC-18, DEC-20, DEC-21)

Tareas: `T-UX-15-D` (`DONE`, Revisión 02 aprobada el 2026-11-25: «LO APRUEBO IMPLEMENTALO») → `T-UX-15-I` (`IN_PROGRESS`, integración backend `/api/v1/classroom/*` + `DEC-18`/`DEC-20`/`DEC-21` + vistas Docente y Monitor Admin en `/workspace`).

## Specs

- S1 · `RF-CLA-01`..`08` + `DEC-17` + `DEC-18` + `DEC-20` + `DEC-21`: pizarra gradual del día para `TEACHER` (disponibles arriba con Tutoría sugerida; en curso/cerradas abajo en gris bloqueadas con responsable), candado de confirmación al iniciar, máximo 1 lista abierta simultánea por docente (al iniciar desaparece el selector de otras secciones), liberación inmediata con 0 registros confirmados (`Cancelar apertura`), padrón vivo con QR/manual sin tardanza ni falta («No registrado» al cerrar con preview TTL 60 s) e independencia total respecto a puerta.
- S2 · Separación de roles (`DEC-21`): vista y menú exclusivos para `TEACHER`, frente a **Monitor en Tiempo Real de Aulas** para `ADMIN` (KPIs en vivo, secciones tomándose ahora con docente/avance y alertas >45 min, inspección en vivo sin interrumpir, destrabe/toma de control, apertura de emergencia, reapertura auditada e interruptor `DEC-20`).
- S3 · Estándar visual del propietario: paleta borgoña/marfil/durazno, `Fraunces` + `Inter`, números tabulares, cero avisos meta («Mueve el cursor…», «3D»), cero nombres reales/inventados de menores y cero pruebas de frontend.

## Tasks

- [x] `T-UX-15-D` · S1-S3 · Inline · Revisión 02 aprobada explícitamente por el propietario el 2026-11-25 («LO APRUEBO IMPLEMENTALO»). Evidencia en `control/evidencias/T-UX-15-D.md`.
- [ ] `T-UX-15-I` · S1-S3 · Inline (con verificador independiente de seguridad) · Integrar Vista Docente + Monitor en Tiempo Real Admin en `/workspace` + `/api/v1/classroom/*` + adaptación `DEC-18` («No registrado»), `DEC-20` (`class_enabled`) y `DEC-21` (1 lista abierta por docente + liberar con 0 registros) (`IN_PROGRESS`).

## Log

- L1 — Autorización del propietario (2026-11-24): «si» para diseñar el prototipo de Aula unificada (`T-UX-15-D`, Pantalla 2 de 6 `DEC-20`). Preparada Revisión 01 en `public/design/st-15/`.
- L2 — Confirmación `DEC-21` del propietario (2026-11-24): «SI Y LAS REGLAS ATERIORES ACORDADASS, GUARDA ESTAS DECISICIONES IMPORTANTES EN ENGRAM» (pizarra gradual que bloquea en gris mostrando responsable, 1 lista abierta a la vez por docente, candado de confirmación, liberar con 0 registros y separación total Docente vs Monitor en Tiempo Real de Administrador). Preparada Revisión 02 (`design/ST-15/revision-02.md`) y registrada `DEC-21` en `docs/adr/ADR-18.md` y Engram (`#1180`).
- L3 — Aprobación e implementación autorizada (2026-11-25): «LO APRUEBO IMPLEMENTALO». Se cierra `T-UX-15-D` como `DONE` con su commit y se inicia `T-UX-15-I`.
