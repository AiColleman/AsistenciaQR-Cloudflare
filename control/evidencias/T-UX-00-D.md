# Evidencia T-UX-00-D — Propuesta ST-00, revisión 01

Estado: **REVIEW**. Propuesta preparada; aprobación del propietario pendiente. No inicia T-UX-00-I ni ninguna otra pantalla. Rama `feature/fundacion-v3`; fecha 2026-10-16, America/Lima.

## Entrega

- [Revisión 01 y criterios de aprobación](../../design/ST-00/revision-01.md).
- [Prototipo](../../public/design/st-00/index.html), `styles.css` y `prototype.js` en la misma carpeta. Ruta local: `/design/st-00/index.html`.
- [Especificación y autorización S1–S5](../../odd/tasks/sistema-visual-v3.md); [prompt ST-00](../../prompts/stitch/ST-00.md).
- Referencia: landing aprobada `public/landing/index.html`, sin modificar. Paleta/familias/fallbacks conservados sin dependencias ni fuentes remotas nuevas.
- Cuatro roles canónicos, tutor como asignación, navegación propuesta por ámbitos y controles de estado exclusivamente demostrativos. Sin API, credenciales, almacenamiento ni asistencia real.

## Comprobaciones

- RED observado: `node node_modules/vitest/vitest.mjs run tests/unit/st00-design.test.ts`, 6/6 fallan porque el prototipo aún no existe (ENOENT).
- GREEN inicial: ST-00 y regresión de landing, 12/12 PASS; pruebas 173 ms, runner 2.08 s. Final tras ajustes de vacío/foco y caso de renderizado: `node node_modules/vitest/vitest.mjs run tests/unit/st00-design.test.ts tests/unit/landing.test.ts`, 13/13 PASS (7 ST-00 y 6 landing), 402 ms de pruebas, runner 3.04 s.
- Comprobación estructural con Node: IDs únicos, destinos DOM existentes, CSS/JS locales presentes, sintaxis y ausencia de APIs de red/almacenamiento: PASS.
- Primer intento HTTP a 127.0.0.1:47833: conexión rechazada, servidor previo detenido. Se reinició el servidor local para presentar la propuesta; no se interpreta el primer intento como PASS.
- Recheck HTTP: `index.html`, `styles.css` y `prototype.js` responden 200. `node --check public/design/st-00/prototype.js` y `git diff --check`: PASS.
- No navegador, capturas, build, suites DB/HTTP ni suite global. No se acredita contraste, responsive observado ni auditoría integral de teclado/accesibilidad; la revisión visual sigue condicionada a solicitud explícita.

## Límite y siguiente paso

El selector de rol no autentica ni concede permisos. No se inventó un endpoint de cambio de rol: SessionView solo enumera roles, sin contexto activo/grants. La integración deberá usar permisos vigentes y validación de servidor; esto se documenta para T-UX-00-I sin implementarlo ahora.

Commit de esta unidad: `3d2492e`, `feat(design): propose ST-00 visual system and navigation`; rollback acotado a los archivos nuevos de diseño/pruebas y sus registros documentales. La landing, APIs y datos existentes no cambian. Runtime de producto: no aplicable, diseño sin integración; comportamiento demostrativo comprobado con Vitest.

Risk: none (prototipo aislado, sin cambios de permisos, contratos, datos o dependencias).
