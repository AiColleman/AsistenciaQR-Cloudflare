# ST-15 — Asistencia en aula unificada · Revisión 02 (`DEC-17`, `DEC-18`, `DEC-20`, `DEC-21`)

- **Tarea:** `T-UX-15-D` (Pantalla 2 de 6 consolidadas en `DEC-20` / `ADR-17`, actualizada con `DEC-21` / `ADR-18`).
- **Prototipo local:** [public/design/st-15/index.html](../../public/design/st-15/index.html)
- **Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de pasar a `T-UX-15-I`).

## Cambios principales de Revisión 02 (`DEC-21`)

1. **Separación total entre Vista Docente y Vista Administrador:**
   - **Vista Docente (`index.html` / `?rol=docente`):** menú lateral exclusivo de docente (`Mi espacio`, `Asistencia en aula`, `Mis solicitudes`), sin módulos administrativos ni pestaña de puerta.
   - **Vista Administrador (`?rol=admin`):** menú de 5 secciones, pestañas `Control de puerta / Monitor de aulas`, interruptor institucional `DEC-20` y **Torre de Control en Tiempo Real** mostrando cuántas listas se están tomando en vivo, quién las opera, barras de progreso, alertas si una sesión lleva >45 min abierta sin cerrar, inspección en vivo sin interrumpir, **Destrabar / Tomar control**, **Abrir (emergencia)** y **Reabrir lista cerrada** con auditoría.
2. **Pizarra gradual del día + regla «1 lista abierta a la vez por docente»:**
   - Al entrar sin sesión abierta, el docente ve arriba **Disponibles para iniciar ahora** (con su Tutoría destacada primero) y abajo en gris **En curso por otro docente / Ya finalizadas hoy** (bloqueadas con nombre del responsable y avance, nunca desaparecidas).
   - Al elegir una sección disponible, se exige **candado de confirmación** (*«¿Confirmas que estás en esta sección?»*).
   - Al iniciar, **desaparece por completo el selector de otras secciones** hasta cerrar o liberar la sesión activa.
3. **Escape limpio ante sección equivocada:**
   - Mientras la lista abierta tenga **0 alumnos confirmados**, el docente dispone del botón **Cancelar apertura (me equivoqué de sección)** que libera la sección de inmediato con auditoría (`?estado=abierta-cero`).
   - Con QR, el servidor rechaza inmediatamente carnets de otra sección (`?estado=otra-seccion`).

## URLs directas para revisar (servidor local `47838`)

- **Docente — Pizarra gradual de secciones:** `http://127.0.0.1:47838/design/st-15/index.html`
- **Docente — Aula abierta con 0 registros (botón Cancelar apertura visible):** `http://127.0.0.1:47838/design/st-15/index.html?estado=abierta-cero`
- **Docente — Aula abierta pasando lista (5/8 marcados):** `http://127.0.0.1:47838/design/st-15/index.html?estado=abierta`
- **Docente — Ficha congelada 30 s (sin tardanza):** `http://127.0.0.1:47838/design/st-15/index.html?estado=preview`
- **Docente — Carnet de otra sección rechazado:** `http://127.0.0.1:47838/design/st-15/index.html?estado=otra-seccion`
- **Docente — Resumen previo de cierre («No registrado»):** `http://127.0.0.1:47838/design/st-15/index.html?estado=cierre-preview`
- **Administrador — Monitor en Tiempo Real de Aulas:** `http://127.0.0.1:47838/design/st-15/index.html?rol=admin`
- **Administrador — Módulo de aula desactivado (`DEC-20`):** `http://127.0.0.1:47838/design/st-15/index.html?rol=admin&estado=modulo-desactivado`
