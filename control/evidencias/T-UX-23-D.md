# T-UX-23-D · Supervisión y reportes

**Estado** · DONE · **Fecha** · 2026-11-25 · **Revisión** · 02

[Prototipo local](http://127.0.0.1:47838/design/st-23/index.html) · [Brief y recorridos](../../design/ST-23/revision-02.md)

El propietario aprobó la revisión para integración el 2026-11-25 con «mas adelante lo mejoramos , implementalo o integralo».

## Entrega

- `public/design/st-23/index.html` incorpora Supervisión y reportes a las vistas de Asistencia del prototipo.
- `public/design/st-23/styles.css` usa la identidad visual de ST-05 y adapta tabla, filtros y paneles al ancho disponible.
- `public/design/st-23/prototype.js` contiene la muestra, las variantes enlazables, filtros y consultas de detalle con revisión de decisiones y exportación simulada.
- La revisión 02 añade vistas por control activo, calendario, turno informativo y secciones que se repueblan con el nivel seleccionado. Puerta incorpora el avance de ingresos, los pendientes por sección, los últimos ingresos y la simulación de nuevas llegadas.

## Comprobaciones

- Lectura estructural con Python de 67 identificadores del HTML, 10 referencias locales, 12 escenarios, 3 configuraciones de controles y 2 niveles. El filtro de sección toma las opciones del nivel elegido.
- `node --check public/design/st-23/prototype.js` completado correctamente.
- `impeccable detect --json public/design/st-23/index.html public/design/st-23/styles.css public/design/st-23/prototype.js` devolvió cero hallazgos.
- Servidor estático local `127.0.0.1:47838`. Se comprobó la revisión 02 en la página y HTTP 200 en los 17 enlaces de revisión y los dos recursos de ST-23.
- Lectura del padrón sintético. Primaria tiene cuatro secciones, 103 esperados, 96 ingresos y 7 pendientes. Secundaria tiene tres secciones, 86 esperados, 69 ingresos y 17 pendientes.
- Pruebas de aplicación y verificación independiente de backend no aplicables a este diseño local. La revisión visual en escritorio y móvil queda a cargo de la aprobación del propietario.
- La revisión global de espacios en blanco señaló una línea final preexistente en `control/evidencias/T-UX-15-I.md:36`. La comprobación de esta entrega se acota a sus archivos.

## Continuación

`T-UX-23-I` queda elegible para conectar la revisión 02 con la aplicación.
