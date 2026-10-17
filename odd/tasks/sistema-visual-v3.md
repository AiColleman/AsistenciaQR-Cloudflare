# Sistema visual y navegación — T-UX-00-D
Objetivo: presentar ST-00 desde la landing aprobada, antes de integrar navegación real. Rama: `feature/fundacion-v3`.
Entrega: `single-pr`, una propuesta de diseño coherente (~600 líneas propias previstas); sin push, PR ni despliegue nuevos. Runner: Vitest enfocado y comprobación estructural, sin navegador.

## Specs

- **S1:** «okeya delante .», en respuesta a continuar T-UX-00-D y después T-UX-00-I. Proponer componentes y estructura interna desde `public/landing/index.html`; la integración y el inicio de sesión son tareas posteriores. Fuente de alcance: `backlog/14_frontend.md`, T-UX-00-D; `prompts/stitch/ST-00.md` conserva el prompt de diseño completo.
- **S2:** «este lading va ser la base para generar el retso de pantallas» y «ya no lo haremos con stich». Mantener paleta cálida, tipografía y jerarquía de la referencia; generar directamente un archivo local verificable y presentar una revisión concreta. No inventar aprobación del resto de ST-00.
- **S3:** ST-00 requiere rol activo, contexto de turno/fecha/sección, navegación sin perder una sección todavía disponible, componentes reutilizables y variantes de cambio de rol, móvil estrecho, teclado, sesión expirada y sin permisos. Usar los cuatro roles de docs/03 y sus ámbitos; tutor es asignación de TEACHER. Los menús propuestos no crean permisos ni endpoints.
- **S4:** «no verifiques visualmente ya que te demoras demasiado y quemas tokens, solo deves verificar visualmente ciando yo lo digo». No abrir navegador ni generar capturas; comprobar código, recursos locales y comportamiento determinista. La aceptación visual queda pendiente del propietario.
- **S5:** Solo datos ficticios, sin API, almacenamiento, credenciales ni escrituras de asistencia. Expirar/denegar retira el contenido de ejemplo; carga o error no representan cero asistencias. Contextos de puerta y aula independientes; no fabricar responsable ni ausencias.

## Tasks

- **T-UX-00-D** · S1–S5 · REVIEW · inline tras mapa delegado de roles/contratos, requerido para decidir navegación · propuesta 01 preparada y comprobada; commit `3d2492e` (`feat(design): propose ST-00 visual system and navigation`). Aprobación explícita pendiente; T-UX-00-I no se inicia.

## Log

- **L1 — petición, 2026-10-16:** «okeya delante .» tras propuesta de continuar T-UX-00-D con estructura interna y componentes, después integrar T-UX-00-I y luego inicio de sesión.
- **L2 — evidencia:** explorador de solo lectura confirma ADMIN, TEACHER, CONTROL_STAFF y GUARDIAN; tutor es asignación. Personal de control puede acceder a aula con grant, docente puede acceder a puerta con grant. `SessionView` no incluye rol activo ni grants: selector exclusivamente demostrativo, sin endpoint inventado. Parent spot check: docs/03 y DTO auth.
- **L3 — ruta:** implementación inline del prototipo aislado bajo `public/design/st-00/`, sin modificar la portada ni rutas/API. Mapa delegado por desconocer límites de navegación, no escritor delegado. Estilos/JS locales sin dependencias nuevas; fuentes con las mismas familias y fallbacks de la landing, sin nuevas descargas. La agrupación de menús se presenta como propuesta.
- **L4 — verificación prevista:** tests deterministas del modelo de revisión, análisis de sintaxis y estructura de recursos. No hay runner visual autorizado; responsive/teclado se especifican en código y quedan sin inspección de navegador. No build, suite DB/HTTP ni suite global. Risk: none; prototipo aislado que no cambia permisos o contratos reales.
- **L5 — pruebas observadas:** RED por archivo todavía ausente (6/6 ENOENT). GREEN inicial 12/12; comprobación final con `node node_modules/vitest/vitest.mjs run tests/unit/st00-design.test.ts tests/unit/landing.test.ts`: 13/13 PASS (7 ST-00 y 6 landing), 402 ms de pruebas, runner 3.04 s. Incluye renderizado con DOM simulado y retirada del ejemplo al denegar acceso. No equivale a inspección de navegador.
- **L6 — entrega:** revisión en `design/ST-00/revision-01.md`; prototipo servido en `/design/st-00/index.html`, CSS y JS locales. HTTP 200 para los tres recursos después de restablecer el servidor anterior, que rechazaba conexión. Sintaxis JS, referencias DOM, IDs y recursos PASS; diffcheck PASS. Servidor retenido para el propietario, sin abrir navegador. Fuentes usan fallbacks locales; aprobar fidelidad/contraste y recorrido real queda pendiente. La revisión es una unidad coherente, sin dividirla artificialmente por líneas; estrategia single-pr, sin PR ni push nuevos.
- **L7 — continuación:** esperar aprobación explícita de la revisión 01. Si se acepta, cerrar T-UX-00-D y recién iniciar T-UX-00-I. La autorización actual no aprueba anticipadamente la navegación ni habilita login. Archivo no relacionado `next-env.d.ts` preservado fuera del commit.
- **L8 — commit de revisión:** `3d2492e`, 12 archivos, 665 inserciones y 3 eliminaciones (668 líneas propias). Supera la previsión aproximada de 600 al incluir variantes, pruebas y documentación; se conserva la unidad single-pr de diseño. Sin push ni PR; RDD sigue desactivado. Enlaces y espejo Engram comprobados.
