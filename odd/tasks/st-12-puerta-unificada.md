# ST-12 — Control de puerta unificado (DEC-20)

Tareas: `T-UX-12-D` (en `REVIEW`, consolida diseño de `ST-12` + `ST-13` + `ST-14` según `DEC-20`) → `T-UX-12-I` (`PENDING`, bloqueada hasta aprobación explícita del propietario).

## Specs

- S1 · `RF-GAT-01`..`07` + `DEC-16` + `DEC-20`: consola unificada de Puerta con selección de punto y turno autorizado, visor óptico con decodificación local y bloqueo antisustitución, mesa lateral de verificación fotográfica y confirmación con TTL de 30 s y reloj del servidor (`Puntual` / `Tardanza`), búsqueda manual sin carnet con motivo auditable, y pestaña integrada de ingresos del día (`NO_ENTRY` al cierre sin afectar aula) y excepciones posteriores.
- S2 · Variantes obligatorias por URL (`?estado=...`): `escaneando`, `preview`, `tardanza`, `confirmado`, `identidad-dudosa`, `qr-revocado`, `turno-equivocado`, `duplicado`, `preview-vencido`, `sin-camara`, `permiso-camara`, `jornada-cerrada`, `no-lectivo`, `ingresos-dia`, `sin-conexion`, `timeout`, `servidor`, `sesion-vencida`, `sin-permiso`.
- S3 · Estándar visual del propietario: marco institucional de 5 secciones (`Asistencia`), alto contraste exterior en visor óptico, números tabulares, cero avisos meta («Mueve el cursor…»), cero nombres inventados de menores y cero pruebas de frontend.

## Tasks

- [ ] `T-UX-12-D` · S1-S3 · Revisión 01 preparada en `public/design/st-12/` (`REVIEW` pendiente visto bueno del propietario).
- [ ] `T-UX-12-I` · S1-S3 · Integrar Puerta unificada en `/workspace` + rutas HTTP `/api/v1/gate/*` + interruptor institucional Puerta/Aula (`PENDING`).

## Log

- L1 — Autorización del propietario (2026-11-24): «1 ADELANTE Y GUARDA ESA DSCION EN ENGRAM» (`DEC-20`: unificar Puerta `ST-12+13+14` como Pantalla 1 de 6) + «si recuerda que debe impactar, lo mas novedoso, profesional». Preparada Revisión 01 en `public/design/st-12/` sin correr pruebas de frontend ni hacer commit hasta aprobación.
