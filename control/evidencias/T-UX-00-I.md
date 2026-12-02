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

## Integración ST-00 revisión 03 — 2026-10-27

Autorización: «si a nusro sistema, rapido» confirma toda la pantalla en el sistema real. Diseño T-UX-00-D cerrado primero en `564f224`. Esta unidad mantiene T-UX-00-I y su estado REVIEW por revisión del propietario sobre la integración.

### Comportamiento y archivos

- `src/app/workspace/route.ts` y `public/workspace/index.html`, `workspace.css`, `workspace.js`: marco institucional aprobado sin logo, identidad/roles/contextos reales, navegación compatible, móvil/teclado, estados de carga/error/sesión/permisos y logout real. Sin controles de revisión ni filas ficticias. Módulos posteriores anuncian que todavía no están habilitados; no generan guardados ni asistencia.
- `src/server/workspace/workspace_service.ts`, `workspace_http.ts`, DTO y ruta API: lectura propia `/api/v1/workspace`, usando la cookie y validación existentes, MFA exigido y revalidado, respuesta privada no-store. Consulta SQL única con colegio/rol/ámbito/vigencia, asignaciones/grants/vínculos vigentes y zona horaria del colegio. ADMIN en otro colegio no amplía acceso; ADMIN+GUARDIAN no amplía vínculos familiares. No documentos, correo, fotos o credenciales.
- `public/login/login.js` dirige al espacio cuando la sesión satisface MFA; mantiene la pantalla de verificación pendiente. Referencia JS versionada para evitar estilos/scripts anteriores en caché. SessionView y transporte/errores existentes no cambian.
- Contrato OpenAPI, catálogo y operaciones JSON: `getWorkspace`/WorkspaceView, 129 operaciones; sin migraciones o dependencias nuevas. Fecha del contexto actual obtenida del servidor, sin consultas históricas inventadas.

### Verificación observada

RED inicial: importación del módulo workspace aún ausente. Prueba PostgreSQL usa datos sintéticos únicos en transacción con rollback. Fallos intermedios de fixtures (UUID/text y getAnimations del DOM simulado) corregidos; no constituyen RED funcional del producto.

Comando final: `node --env-file-if-exists=.env.local node_modules/vitest/vitest.mjs run tests/unit/workspace.test.ts tests/unit/login.test.ts tests/unit/login-feedback.test.ts tests/integration/workspace-context.test.ts`: **35/35 PASS**, 1,88 s de runner, 1,18 s de tests. `npm run typecheck`: PASS. No suite global ni build por ser una tarea del bloque frontend aún abierto.

Verificación independiente en copias aisladas TEMP: candidato inicial 30/30 PASS; regresión login/login-feedback/auth-http en base 23/23 PASS; auth-http candidato 8/8 PASS; typecheck PASS. Encontró pérdida de sección B al ir a puerta y volver a aula. Regresión incorporada y RED reproducido; corregido con memoria separada por colegio/rol/tipo, revalidada contra los contextos autorizados actuales. Recheck independiente limitado: **1 PASS, 10 omitidas por filtro**, 41 ms de prueba, sin bloqueos restantes. Probes adicionales incorporados: limpieza de datos tras 403/offline, respuesta tardía después de logout, vigencias y hash de datos intacto tras rechazo de sesión expirada.

Next local en `http://127.0.0.1:3000`: `/workspace`, `/login` y JS real HTTP 200; API sin sesión HTTP 401. No navegador ni capturas de la integración, conforme preferencia vigente. El tamaño y contraste heredados del login aprobado no cambian; excepción tiny-text limitada a su archivo y otros avisos previos quedan documentados para decisión separada. No se amplió esta tarea para rediseñar acceso.

### Continuación

Entrar por `/login` con una cuenta existente autorizada; tras MFA cuando corresponda, ir a `/workspace`. Las cuentas sin ámbitos vigentes muestran un estado vacío real. La interfaz de MFA y las pantallas de negocio conservan sus tareas; no se habilita ningún bypass. Pendiente: revisión del propietario de lo integrado; no iniciar otra tarea. Sin push, PR, despliegue ni gastos. Servidor Next PID 8248, puerto 3000; puede detenerse con `Stop-Process -Id 8248` al terminar la revisión.

Rollback: rutas/activos/DTO/servicio workspace, destino y versión JS del login y registros/contrato de esta unidad. Login/API anteriores, datos y migraciones conservados. Risk: item 2 (lectura de contexto autenticado); item 3 (cliente de login compartido).

Commit de integración: e14afce (feat(workspace): integrate approved institutional workspace). Diseño cerrado antes en 564f224. Parent spot check del recheck: 1 PASS, 10 omitidas por filtro, 8 ms de prueba. Sin push ni PR.

## Cuenta local de revisión — 2026-10-27

Solicitud explícita: «DAME CREDENCIALES PARA ENTRAR». Provisionados únicamente registros sintéticos nuevos en PostgreSQL local: una cuenta TEACHER, colegio de revisión, sección 4.° B, asignación TUTOR y un grant class.start para esa sección; sin ADMIN ni estudiantes. No se alteran cuentas reales, guardas o política MFA. Contraseña aleatoria con hash scrypt; secreto entregado solo al propietario en chat, sin guardarlo en documentación/memoria externa.

Comprobación real HTTP en `http://localhost:3000`: login 200, lectura workspace 200 con un único colegio/contexto propios y logout 200. El alias 127.0.0.1 devuelve 403 en login por la comprobación de origen: se usa localhost sin relajar protecciones. Navegador abierto en esa entrada. Verificación independiente mediante consultas en transacción READ ONLY y rollback: cuenta/colegio activos, un rol TEACHER vigente, cero ADMIN, una asignación TUTOR vigente no revocada, un grant class.start propio vigente no revocado, cero estudiantes y cero apoderados de esa cuenta. Sin cambios de código ni suites nuevas: configuración de fixture local verificada por recorrido real y lectura independiente.

Cuenta técnica de revisión: `1a61d193-b81e-4163-b263-5a049be2316d`; colegio `58e492f8-cd80-4605-a61b-10fe20f6c9ea`. Estos IDs permiten identificar únicamente los registros creados para esta revisión. T-UX-00-I permanece REVIEW. Los ajustes de legibilidad del login siguen pendientes de autorización.

Corrección de ingreso local por solicitud de demos por rol: GET /login redirige el alias de loopback al APP_URL canónico localhost únicamente en desarrollo y con el mismo puerto. No cambia POST/CSRF, cookies ni producción. RED 200 frente a 307 observado; GREEN 11/11 pruebas enfocadas (origen y auth HTTP), 195 ms de tests. HTTP real 127.0.0.1/login confirma 307 a localhost/login.

## Demos por rol y MFA real — 2026-10-27

Solicitud: «POR QUE TE DEMORAS EN CREAR CREDENCIALES CORRECTAS, POR EJEMPLO DEBE HABER UNO DE ADMINISTRADOR , PORTERO, PARA CADA ROL UNA DEMO». La corrección del alias local se cerró primero en `32c31fb`. Se mantiene el mismo T-UX-00-I en REVIEW y se amplía únicamente el acceso necesario para revisar cada rol, sin completar otros módulos.

La ruta POST `/auth/mfa/verify` conecta el servicio existente y conserva contrato MfaInput → Ack; valida sesión/origen/JSON y emite cookie HttpOnly rotada solo después de validar la nueva sesión y el claim. Límite por cuenta usando namespace separado de intentos de login; código correcto almacenado solo como HMAC para claim atómico con TTL 90 s. El cliente vuelve a `/me` y entra al workspace solo con MFA verificado. Se reutilizan estilos de formulario del acceso aprobado. No se implementó recuperación/enrolamiento público ni se desactivó MFA.

`npm run demo:seed` y `npm run demo:code` tienen ayuda con `--help`. Seed solo de desarrollo con PostgreSQL loopback explícito, sin sobrescribir cuentas ajenas. Crea cuatro roles/cuentas, colegio/sección/grants/vínculo sintéticos. Claves generadas y TOTP solo en archivo privado `scratch/local-demo-access.json` ignorado por Git; no se publican en servidor o repositorio. El administrador queda enrolado en MFA mediante el servicio real. No se guardan secretos en esta evidencia.

Pruebas enfocadas: 51/51 PASS y `npm run typecheck` PASS. Verificador independiente: 51/51 candidato, 29/29 regresión base, tipos PASS; ocho claims concurrentes produjeron un ganador y siete rechazos. Probes privados de origen/cuerpo/limiter/identidad revocada/Ack malformado/cookie no verificada y cambio de cuenta incorporados. Detectó guard de conexión remota abierto cuando connectionString dejaba host vacío: RED reproducido con query simulada y sin red; corregido parsing explícito antes de I/O. Siete probes PASS y tipos PASS; recheck limitado 1 PASS/1 omitida por filtro, sin bloqueos restantes. Fallo inicial del fixture seed por UUID/text se corrigió tras rollback, sin producir datos parciales.

Prueba HTTP real de cada rol: login 200, workspace 200 con su colegio/rol/contexto y logout 200. ADMIN pendiente recibe 403 de workspace, su código válido devuelve MFA 200 y el mismo código repetido devuelve 429 sin cookie. Se verificaron cuatro roles distintos y un vínculo familiar propio con consultas read-only. Un portero con permiso de puerta abre el turno autorizado.

Reproducción del problema reportado por el propietario: la pestaña conservaba el formulario antiguo en 127.0.0.1. Al recargar, GET redirigió a localhost; se ingresó con la cuenta demo docente y se comprobó por UI el destino `/workspace`, perfil, sección y navegación reales. La sesión se dejó abierta al propietario. No se inspeccionaron otras vistas o datos reales.

Continuación: propietario revisa las cuatro demos; cerrar sesión para cambiar de rol. Tipografía/contraste heredados del login siguen sin modificación. Sin build, suite global, nuevas dependencias/migraciones, PR/push/despliegue. Risk: items 2, 3 y 4.

Commit de demos/MFA: 0fc4cc2; entrada local previa: 32c31fb. Parent spot check del guard remoto: 1 PASS/1 omitida por filtro. RDD comprobado OFF global; no judgment-day/revisión nativa. Verificación de Codex finalizada, sin bloqueos.

## Aprobación de escritorio — 2026-10-27

El propietario confirma «ST 00 PASA YA LO REVISE», después de revisar la implementación. Esta aprobación corresponde a la revisión de escritorio; no acredita una prueba específica de teclado ni una revisión móvil. La instrucción previa «otro nada de movil despues ya ultimo cuando integremos web hai talvez se revise a movil por el momneto no» posterga toda revisión móvil. La comprobación del recorrido de teclado integrado permanece pendiente. T-UX-00-I conserva REVIEW para el alcance integral mientras faltan esas evidencias; no se repite la revisión visual del propietario ni se realizan nuevas pruebas en esta actualización documental.

## Comprobación de teclado en escritorio — 2026-10-27

El propietario solicitó la comprobación y autorizó usar la pestaña abierta. En la sesión demo de personal de control, Tab avanzó de Mis operaciones a Puerta y desde el contenido principal a Actualizar; el foco de Actualizar se observó con borde visible. Enter abrió Mis operaciones y luego Puerta; Escape dejó el foco en Actualizar. Se restauró Puerta. `node node_modules/vitest/vitest.mjs run tests/unit/workspace.test.ts`: 12/12 PASS. No se revisaron todos los roles o controles ni se hizo una auditoría integral de accesibilidad. La revisión móvil sigue postergada por instrucción del propietario, no aprobada ni probada en esta comprobación.

## Cierre del alcance autorizado de escritorio — 2026-10-27

El propietario solicita «ENOTNCES CORRIGE TODO LO QUE YA ESTA HECHO PARA CERRAR ESE BLOQUE», después de aprobar ST-00 y pedir postergar móvil. T-UX-00-I pasa a DONE para el alcance de escritorio: integración `e14afce`, autorización visual del propietario y comprobación básica de teclado anteriores. La revisión móvil queda expresamente diferida y no se presenta como realizada. La siguiente tarea de diseño según el índice es T-UX-02-D, sujeta a sus dependencias; T-UX-01-I continúa en REVIEW por su propia validación final.

## Demo de Puerta en la landing · 2 de diciembre de 2026

El propietario aprobó [la propuesta de Figma](../../design/ST-00/landing-demo-puerta.md) con «integralo al lading». «Cómo funciona» presenta el selector lateral y un celular para escanear, verificar y confirmar dos carnés ficticios. La cámara simulada queda lista tras cada confirmación y la lista conserva los ingresos de la demostración.

**Verificación**

- `npm.cmd run typecheck -- --incremental false` pasó. `node.exe --check` validó el controlador y los dos scripts en línea. PostCSS analizó la hoja de la demo. `git diff --check` pasó tras corregir los espacios de una línea vacía.
- Las dimensiones de los 22 usos de imágenes coinciden con los archivos locales. Se revisaron los 18 SVG exportados de Figma, incluido el icono que cambia en el botón al avanzar.
- Verificación independiente de fuente `PASS` contra `c6edf87` en un candidato aislado. Se comprobó la continuidad de los dos ingresos, el regreso al escáner, el reinicio, el uso exclusivo de datos ficticios y la compatibilidad del cambio con el carné, el preloader y los módulos de la portada.
- Pruebas de backend no aplicables a esta unidad estática. Se adaptaron las comprobaciones existentes del documento y del selector de turno. La comprobación de la interacción en navegador y la revisión visual corresponden a la simulación integral.

## Revisión final de la landing · 2 de diciembre de 2026

El propietario aprobó [el bloque por rol](../../design/ST-00/landing-enfoque-puerta.md) con «integralo asi nomas». La ruta pública `/` presenta Familias, Portería y Dirección sobre el fondo durazno. La ficha familiar se amplía para mostrar el registro. El carné de Portería se acerca al lector y aparece la confirmación. Dirección alterna Mañana y Tarde y abre sus secciones desde el detalle por grado. El cierre usa la foto original del portón y muestra el ingreso sin carné.

La portada, la credencial 3D, la cinta animada y la demo del celular conservan su composición. El contenido público se centra en Puerta. Las interacciones del bloque utilizan valores locales de la propuesta y funcionan sin acceder a registros escolares.

**Verificación**

- `node node_modules/vitest/vitest.mjs run tests/unit/landing.test.ts -t "serves the approved document and local resources without collecting credentials" --reporter=dot` pasó, con 1 caso ejecutado y 5 omitidos por el filtro. Se observó RED por la ausencia del nuevo bloque antes de la integración. El caso revisa la respuesta HTTP, los recursos y los textos retirados.
- `npm run typecheck` pasó. El análisis estático validó la sintaxis de los scripts, los enlaces y referencias ARIA, las dimensiones de los cinco recursos nuevos de Figma, la fotografía única del portón y los dos grupos equivalentes de la cinta.
- La verificación independiente de fuente y seguridad contra `d3d5152` pasó. Su revisión focalizada confirmó la restauración del origen izquierdo de la barra de lectura. El simulacro integral conserva la comprobación de la interacción en navegador.
- Se registró en Impeccable una excepción local de sombras para el encabezado y el escudo de carga de la portada aprobada. El detector pasó sobre el documento después del ajuste.

El alcance entregado es la revisión local de la landing. El despliegue pertenece al paso de producción.
