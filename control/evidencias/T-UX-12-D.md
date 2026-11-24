# Evidencia — T-UX-12-D · Diseño de Control de puerta unificado (ST-12 · DEC-20)

**Estado:** DONE (Revisión 01 aprobada explícitamente por el propietario el 2026-11-24: «ya implementalo»).

## Entregables preparados
- Prototipo local: [`public/design/st-12/index.html`](../../public/design/st-12/index.html), [`styles.css`](../../public/design/st-12/styles.css), [`prototype.js`](../../public/design/st-12/prototype.js).
- Brief de revisión 01: [`design/ST-12/revision-01.md`](../../design/ST-12/revision-01.md).
- Seguimiento ODD: [`odd/tasks/st-12-puerta-unificada.md`](../../odd/tasks/st-12-puerta-unificada.md).

## Alcance cubierto (consolidación DEC-20: ST-12 + ST-13 + ST-14)
- Consola dividida de alta velocidad: cámara óptica de alto contraste con retícula, barrido láser continuo y bloqueo antisustitución cuando entra una lectura + mesa lateral de verificación fotográfica con cuenta regresiva de 30 s, puntualidad calculada por servidor y confirmación explícita.
- Búsqueda manual acotada con motivo cuando el estudiante llega sin carnet físico (`RF-GAT-05`).
- Pestaña integrada de ingresos de la jornada, falta de ingreso (`NO_ENTRY`) al cierre sin afectar aula (`DEC-16`) y registro de excepción posterior al cierre (`RF-GAT-07`).
- 19 variantes verificables mediante `?estado=...`, sin barras de demo visibles, sin textos meta y sin nombres de menores.
- Pruebas de frontend y apertura automática de navegador: **no ejecutadas** por instrucción permanente del propietario.

## Próxima acción
- Presentar Revisión 01 y enlaces de variantes al propietario; tras su aprobación explícita, cerrar `T-UX-12-D` e integrar `T-UX-12-I` en `/workspace` conectada a `GateService`.
