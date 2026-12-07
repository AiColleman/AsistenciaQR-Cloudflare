# ST-26 · Portal familiar · Tarjeta de avisos de Puerta por Telegram

**Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de integrar en `src/ui/screens/family/PortalProfileScreen.tsx`).

## Alcance y decisiones visuales

- Se inserta una tarjeta dedicada en **Mis datos** (`PortalProfileScreen.tsx`) debajo de *Datos del apoderado* y antes de *Estudiantes vinculados*, manteniendo intacto el carácter **100 % solo lectura** de las asistencias (`DEC-23` / `ADR-20`).
- Conserva el sistema visual aprobado en `src/app/globals.css` (`#faf6f1` fondo marfil, `#7a243a` vino institucional, tarjetas blancas con borde `#e9dfd6`, objetivos táctiles de al menos 44 px).
- Modela los 4 estados reales expuestos por `GET/POST/DELETE /api/v1/portal/telegram`:
  1. **Sin vincular:** botón primario *Activar avisos en Telegram*.
  2. **Enlace temporal generado (15 min):** botón directo a `https://t.me/asitenciaqr_colegio_bot?start=<token>` y regeneración de enlace.
  3. **Activo:** insignia verde con el `@usuario` vinculado (sin exponer `chat_id` ni tokens) y acción *Desactivar avisos*.
  4. **Desactivado / Bloqueado:** aviso claro y botón *Volver a activar en Telegram*.
- Incluye vista previa lateral del mensaje real de Puerta (`Ingreso registrado en Puerta`, fecha, hora local y puntualidad).

## Revisión

- Ruta local del prototipo: `public/design/st-26-telegram/index.html`.
- Datos 100 % sintéticos (`Estudiante 01 Sintético`, `apoderado.demo@colegio-demo.test`).
- **Pruebas de código:** N/A (revisión de diseño previa a la integración).
