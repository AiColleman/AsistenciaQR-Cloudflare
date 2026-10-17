# Evidencia T-UX-00-I — entrega de landing

Estado: REVIEW (landing implementada; aceptación visual del resultado y alcance restante pendientes). Alcance autorizado: integrar la landing aprobada; no cerrar el sistema visual y navegación autenticada completos.

## Referencia y autorización

- Fecha: 2026-10-16, America/Lima. Rama: `feature/fundacion-v3`.
- Especificación S1–S5 y log: [odd/tasks/landing-v3.md](../../odd/tasks/landing-v3.md).
- Aprobación literal: «okey eso aplicaremos al sistem real, guardalo en engram»; referencia conservada en Engram 728. Implementación autorizada: «entonces adelnate con la implementacion de la lading».
- Origen: `C:/Users/yaran/Downloads/compracto/compacto.html`, SHA256 `BCD403D3791BF3AEFFE3728F21DDDD282751312D620993FBBBE831021F67BE67`.
- Foto local: `unnamed.webp`, 34362 bytes. No contiene datos de asistencia ni credenciales. Dos imágenes adicionales de Unsplash se conservan como referencias ilustrativas; no acreditan fotos reales del colegio.
- La instrucción posterior «ya no lo haremos con stich» reemplaza la dependencia de Stitch. Se conservan IDs y archivos históricos, sin inventar aprobación MCP.

## Comportamiento y archivos

- `src/app/route.ts`: `/` sirve la portada HTML mediante un Route Handler estático de Next.js, con Content-Type UTF-8. No usa iframe ni altera rutas API existentes.
- `public/landing/index.html`: composición, CSS y animaciones de la referencia. El bloque WebGL original se conservó íntegro; se ajustaron rutas de foto, demostración y modal de acceso.
- `public/landing/demo.js`: ejemplos independientes por estudiante, con preview/confirmación de puerta y registro autónomo de aula; mañana/tarde diferenciadas y consulta familiar sincronizada. No usa API, almacenamiento ni datos reales.
- `public/landing/unnamed.webp`: copia de la foto aprobada.
- `tests/unit/landing.test.ts`: respuesta pública, recursos, ausencia de captura de contraseñas, independencia de controles, confirmación previa y turnos/consulta familiar.
- Instrucciones, requisitos, backlog y briefs vigentes: generación directa y revisión explícita. Se mantienen las rutas históricas `prompts/stitch` para conservar referencias.

## Comprobaciones observadas

- RED: `npx vitest run tests/unit/landing.test.ts` falló al faltar la ruta antes de implementarla. Un primer intento no pudo iniciar esbuild por `spawn EPERM`; ejecución autorizada fuera del sandbox permitió observar el fallo de módulo ausente.
- GREEN: el mismo comando pasó 4/4 pruebas; 36 ms de ejecución de pruebas, 1.13 s total del runner.
- Sintaxis: `node` y `vm.Script` analizaron los 2 scripts inline sin errores.
- `npm run typecheck`: PASS después de archivar `.next/types` obsoleto en el directorio temporal del sistema. Los errores iniciales correspondían a la página/layout eliminados del baseline, no a la nueva ruta.
- Verificación independiente en copia temporal: `npm run build` PASS; `/` prerenderizado y ambas rutas API conservadas. `npm run typecheck` PASS. Después se corrigieron únicamente rótulos y documentación; sintaxis y prueba enfocada volvieron a pasar sin repetir el build.
- Regresión final: `npx vitest run tests/unit/landing.test.ts`, 5/5 PASS; 43 ms de pruebas, 1.20 s total. El caso adicional ejecuta el script real con DOM mínimo y cambia de estudiante manteniendo el paso de aula abierto. La discrepancia se reprodujo antes en navegador.
- Recheck independiente: blockers de documentación e identidad resueltos; 5/5 PASS (42 ms; runner 1.95 s), más comprobación de cambio de estudiante con aula abierta (43 ms; 1.91 s).
- Navegador integrado: `/` HTTP 200, `text/html; charset=utf-8`; carnet WebGL visible; aula confirmable antes de puerta, preview sin ingreso hasta confirmar, familia de secundaria con turno tarde y ejemplo 01:53 PM; identidad y sección operativas sincronizadas.
- Responsive observado: anchos 360, 390, 768 y 1440 px sin desbordamiento horizontal. Módulo de aula activado con teclado; diálogo recorre foco y cierra con Escape. Consola sin errores registrados durante la revisión. No equivale a auditoría integral de accesibilidad.
- Capturas locales: `C:/Users/yaran/.codex/visualizations/2026/10/17/01a147ba-b3d0-7901-86f4-f41e75f4263b/landing-desktop.png` y `landing-mobile.png` en la misma carpeta.
- Auditoría documental completa: no pudo iniciar con Python del usuario ni con el runtime incluido, por ausencia de PyYAML (`No module named 'yaml'`). No se instalaron paquetes. Comprobación estructural alternativa PASS: JSON del catálogo, IDs únicos, archivos y enlaces de entrega, más `git diff --check`.
- No se ejecutaron suites DB/HTTP ni la suite global: no cambia backend ni cierra el bloque frontend.

## Límites y continuación

El acceso institucional todavía no tiene pantalla implementada: el botón abre información de disponibilidad y no solicita credenciales ni anuncia sesión verificada. Las acciones de la portada se identifican como demostración y nunca anuncian un guardado real. No se acredita una certificación completa de accesibilidad ni funcionamiento sin conexión.

Se preservan CDN de Tailwind, Three.js r128, GSAP 3.12.5 y Lenis 1.1.18, fuentes Google y dos referencias Unsplash de la maqueta. No se cambiaron dependencias npm. El guard histórico `stitch_quality_service` no es consumidor de esta portada ni certifica el origen local; su evolución general no forma parte de esta entrega.

Pendiente: aceptación del propietario sobre la implementación mostrada y auditoría documental completa cuando esté disponible el entorno de tools/requirements-docs.txt. Commit de entrega: `39932e1` — `feat(landing): integrate approved institutional homepage`. No iniciar otra pantalla ni marcar T-UX-00-D o el alcance completo T-UX-00-I como DONE.

Risk: item 5 (recursos frontend externos incorporados a la aplicación).

## Corrección acotada

La única tanda corrigió las instrucciones activas restantes de MCP en auditoría/credenciales/fundación y la identidad/etiquetas del teléfono al alternar estudiante. No se cambiaron contratos API, autenticación, DB ni dependencias npm. La función completa del carnet conserva 16963 caracteres idénticos a la referencia. La prueba final y el navegador corroboraron el paso de aula activo al cambiar nivel.

Normalización final: eliminados espacios finales de seis líneas vacías del HTML copiado; scripts ejecutables sin cambios. `git diff --cached --check` pasó antes del commit.

## Corrección de entrada — 2026-10-16

El propietario solicitó corregir la doble entrada y hacer push, sin comprobación visual. La animación de la portada esperaba `preloader:done`, emitido 650 ms después de comenzar a desaparecer la pantalla de carga; `gsap.from` volvía a ocultar contenido expuesto. La entrada ahora se inicia con `preloader:reveal` antes del fade; el evento final se conserva y el listener continúa ejecutándose una sola vez.

Regresión por el script real con reloj simulado: RED observado porque comenzaba el fade sin preparar la entrada; GREEN 6/6 con `node node_modules/vitest/vitest.mjs run tests/unit/landing.test.ts` (125 ms, runner 1.73 s). La prueba también avanza hasta retirar el preloader y confirma que no se repite la entrada. Los intentos previos de preparar el DOM simulado fallaron por mocks incompletos y no cuentan como RED funcional. Sin navegador, capturas, nuevo build ni suite global, conforme instrucción explícita. Regla permanente registrada en AGENTS.md y documento 15. Commit: `fix(landing): coordinate initial hero reveal` en la misma rama. No se modifica el estado REVIEW del alcance pendiente.

Risk: none (animación local; sin cambios en contratos, backend ni dependencias).
