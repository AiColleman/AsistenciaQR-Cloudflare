# Evidencia T-UX-00-D — Propuesta ST-00, revisión 01

Estado: **REVIEW**. Propuesta preparada; aprobación del propietario pendiente. No inicia T-UX-00-I ni ninguna otra pantalla. Rama `feature/fundacion-v3`; fecha 2026-10-16, America/Lima.

## Entrega

- [Revisión 01 y criterios de aprobación](../../design/ST-00/revision-01.md).
- [Prototipo](../../public/design/st-00/index.html), `styles.css` y `prototype.js` en la misma carpeta. Ruta local: `/design/st-00/index.html`.
- [Especificación y autorización S1–S5](../../odd/tasks/sistema-visual-v3.md); brief histórico `prompts/stitch/ST-00.md` (retirado por `DEC-20`).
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

## Revisión 02 — 2026-10-20

Autorización: «aya entonces adelante», tras explicar y proponer retomar ST-00. [Brief de revisión 02](../../design/ST-00/revision-02.md); [propuesta HTML](../../public/design/st-00/revision-02.html). Se conserva revisión 01. Navegación carmín, contexto visible, componentes abiertos y controles visibles de perfiles/estados, usando la identidad aprobada de landing y login. SVG locales sustituyen los símbolos de la presentación; modelo demostrativo reutilizado y fecha ficticia actualizada.

Lectura estructural: IDs únicos, referencias DOM y recursos presentes; se preserva el primer nodo de texto del selector de sección. HTTP 200 para HTML, CSS y JS en 127.0.0.1:47834. Sin navegador ni capturas; no se acredita revisión visual. Sin tests, build ni commit del borrador antes de aprobación. Las pruebas anteriores corresponden únicamente a revisión 01.

Continúa **REVIEW**. Punto de continuación: presentar revisión 02 al propietario y esperar aprobación explícita; T-UX-00-I no se inicia.

## Revisión 03 — 2026-10-20

02 rechazada: «no me gusta hay que mjorarlo mas , que sea brutal, profesional». Tras inspección visual autorizada de 02, sugerencias y consulta de hover, «entonces nuevamente haces ?» autoriza [revisión 03](../../design/ST-00/revision-03.md). Prototipo: `public/design/st-00/revision-03.html`, CSS/JS del mismo número. Cabecera/contexto compactos, área de trabajo blanca, accesos demostrativos por perfil, guía secundaria y hover/foco/pulsación breve. Identidad y revisiones anteriores preservadas.

Lectura estructural: IDs/referencias/recursos locales presentes, HTTP 200 de HTML/CSS/JS, `node --check` y diffcheck correctos. Sin tests, build, commit, navegador ni capturas de 03. La inspección visual previa solo acredita 02. Continúa REVIEW, pendiente de aprobación explícita; no inicia T-UX-00-I.

Risk: none (prototipo aislado, sin cambios de permisos, contratos, datos o dependencias).


## Punto de cierre — 2026-10-20

El propietario dice «guarda en engram que me voy a dormir». Detener aquí el trabajo; no continuar tareas durante su ausencia. ST-00 revisión03 sigue siendo un prototipo, no está integrado en la aplicación. Pie lateral eliminado; encabezado aprobado/aplicado con nombre en dos líneas, sin cápsula MPB. Los avisos de login08 sí se integraron antes en la aplicación, commits `762f7d5` y `32e0a97`, con 23/23 pruebas enfocadas y typecheck correctos.

Logo oficial recibido (247×247 px), conservado como referencia en `design/ST-00/assets/school-logo-original.png`, sin enlazarlo a la UI. Recomendación presentada: colocarlo arriba del nombre, alineado a la izquierda, a 48–56 px de alto, preservando colores/proporciones. **Colocación aún no autorizada ni aplicada**. Primer paso al volver: retomar la decisión del logo y la revisión completa de ST-00 antes de integrar T-UX-00-I. URL de referencia: `http://127.0.0.1:47834/design/st-00/revision-03.html` (puede requerir reiniciar el servidor local). Los borradores02/03 y sus documentos siguen sin commit. No iniciar MFA ni otros módulos.

## Firma institucional autorizada — 2026-10-27

El propietario aprueba con «adelante» la propuesta de «I.E.P.» pequeño sobre el nombre en dos líneas, peso moderado y descriptor separado; mantiene la decisión sin logo. Aplicado únicamente en HTML/CSS de revisión 03: Inter 11 px, Fraunces regular 24 px/1,25, descriptor 13 px con separación de 16 px y divisor tenue. HTML/CSS servidos coinciden con los archivos locales y responden HTTP 200; lectura estructural y diffcheck correctos. Hook de diseño sin hallazgos deterministas. Tests no aplicables a este ajuste tipográfico; sin build, commit ni inspección visual de los nuevos bytes. T-UX-00-D permanece REVIEW; próximo paso: revisión del propietario al recargar la propuesta. Risk: none; presentación aislada, sin cambios de lógica o contratos.

Recuperación posterior por «no noto ningun cambio»: reproducidos HTML anterior y CSS viejo en la pestaña. Tras recargar HTML, el identificador nuevo aún heredaba Fraunces de 19 px y el nombre conservaba 23 px/peso 500. La respuesta del servidor coincidía con el archivo actual. Versionada la referencia a `revision-03.css?v=20261027-brand` y recargada la pestaña existente: estilos computados ahora Inter 11 px, nombre 24 px/peso 400/interlineado 30 px y descriptor separado 16 px; captura confirma actualización sin logo. La inspección corresponde únicamente a esta vista; aprobación completa pendiente. Sin tests, build ni commit. Risk: none.

## Aprobación y cierre — 2026-10-27

El propietario pide «mmm aplicalo de una ez por todas» y confirma «si a nusro sistema, rapido» al preguntar por integrar toda la pantalla en la aplicación real. Revisión aprobada: `public/design/st-00/revision-03.html`, con firma institucional «I.E.P.», nombre en dos líneas y sin logo. T-UX-00-D queda DONE; se conserva revisión 02 y su CSS importado. La captura/estilos computados de la recuperación anterior acreditan esta vista; no se inventa auditoría integral ni datos reales. Cierre documental/diseño: pruebas de negocio no aplicables; recursos, estructura, sintaxis JavaScript y diffcheck son las comprobaciones de esta unidad. Integración posterior T-UX-00-I separada, con contratos reales. Rollback: archivos de diseño 02/03 y sus registros; APIs y login no cambian. Risk: none.
