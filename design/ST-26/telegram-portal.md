# ST-26 · Portal familiar · Tarjeta de avisos de Puerta por Telegram

**Estado:** `INTEGRATED` (prototipo aprobado explícitamente por el propietario el 2026-12-06 con «aya entonvces integralo las pantallas» e integrado en `src/ui/screens/family/PortalTelegramSection.tsx` + `src/ui/screens/family/PortalProfileScreen.tsx`).

## Enlaces de revisión en Figma (`rX1gjginmpFotJAcMyARyM` · Página `289:122`)

- [Prototipo interactivo desde Sin vincular (`476:533`)](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=289%3A122&node-id=476-533&starting-point-node-id=476%3A533)
- [Diseño editable · 01 Sin vincular (`476:533`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=476-533)
- [02 Enlace listo (`476:614`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=476-614) · [03 Activo (`476:703`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=476-703) · [04 Desactivado (`476:786`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=476-786)
- [Vista móvil 390 px (`476:1121`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=476-1121) · [Componente 4 variantes (`475:717`)](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=475-717)

## Alcance y decisiones visuales

- Referencia de composición tomada de **21st.dev** (*Notification Settings Switches* `#47866` y *Notification Settings Card* `#25309`) adaptada al sistema visual **Editorial Institucional** (`Asistencia v3 Tokens` en Figma: `#FAF6F1`, `#FFFFFF`, `#7A243A`, `Fraunces` + `Inter`), bajo criterios de **Impeccable** (cero tarjetas anidadas con doble borde, cero emojis en UI usando íconos vectoriales SVG, cero kickers encima de títulos y objetivos táctiles de 44 px).
- Se inserta debajo de *Datos del apoderado* y *Estudiantes vinculados* en `Mis datos` (`1440×960` sin desbordar), manteniendo el portal **100 % solo lectura** sobre asistencias (`DEC-23` / `ADR-20`).
- Modela los 4 estados reales expuestos por `GET/POST/DELETE /api/v1/portal/telegram`:
  1. **Sin vincular:** botón primario *Activar avisos en Telegram*.
  2. **Enlace listo (15 min):** botón primario *Abrir en @asitenciaqr_colegio_bot* + secundario *Generar nuevo enlace*.
  3. **Activo:** insignia verde con `@usuario` vinculado (sin exponer `chat_id` ni tokens) y botón *Desactivar avisos*.
  4. **Desactivado:** insignia de estado y botón *Volver a activar en Telegram*.
- Vista previa lateral del formato real de Puerta (`Ingreso registrado en Puerta`, fecha, hora local, puntualidad) y garantía de canal privado 1 a 1 con grupos deshabilitados.

## Revisión

- Datos 100 % sintéticos (`Lucía Vega`, `Mateo Rojas`, `Clara Vega`, `I.E.P. María Parado de Bellido`).
- **Pruebas de código:** N/A (revisión de diseño en Figma previa a la integración).
