# Evidencia T-UX-01-D — Diseño de acceso aprobado, revisión 06

Estado: **DONE**, revisión 06 aprobada explícitamente. Fecha: 2026-10-17, America/Lima. Rama `feature/fundacion-v3`. La integración y su aceptación se registran por separado en T-UX-01-I.

## Cierre vigente: revisión 06

El propietario indicó: «okey implementalo, eso si usa odd, debes estar guardado desiciones de como me gusta el frontend para hacer el resto de pntallas mas facil». Aprueba [revisión 06](../../design/ST-01/revision-06.md), referencia `public/design/st-01/revision-06.html`, SHA-256 `BA5DFFF368519EDD1ABFBA06B56628E178CBD3AA12BFD27A4F07DFFD62EA680B`.

Preferencias registradas en [decisiones frontend](../../design/frontend-decisions.md), PRODUCT.md y Engram. Los bocetos 02–06 no ejecutaron pruebas, conforme a la instrucción posterior del propietario. Este cierre documental usa aprobación explícita, lectura de fuentes/recursos y referencia verificable; no requiere test de código. Sin inspección visual automática nueva ni build. El historial siguiente corresponde únicamente a revisión 01.

## Historial: entrega y autorización de revisión 01

- «hazlo, despues se implementa con mi provación» autoriza generar una propuesta, no integrarla.
- [Revisión y prompt](../../design/ST-01/revision-01.md); [especificación S1–S5](../../odd/tasks/inicio-sesion-v3.md).
- Prototipo en `public/design/st-01/index.html`, estilos y controlador locales; foto ya existente `public/landing/unnamed.webp`.
- La landing, la propuesta ST-00 y el archivo aportado no cambian. Se prepara ST-01 por prioridad posterior del propietario; ST-00 sigue REVIEW.

## Comprobaciones observadas

- RED: `node node_modules/vitest/vitest.mjs run tests/unit/st01-design.test.ts`, 6/6 fallan con ENOENT antes de crear la propuesta.
- GREEN inicial: 6/6 PASS, 28 ms, runner 875 ms. Final tras ajustar serialización nativa y ampliar prueba de DOM: 6/6 PASS, 34 ms, runner 896 ms.
- Cobertura: acceso único, recurso institucional existente, formato y campos faltantes, mensajes genéricos, espera sin temporizador inventado, no red/almacenamiento, mostrar/ocultar, foco/ARIA de error y carga, envío demostrativo sin éxito autenticado ni credenciales conservadas.
- Sintaxis `node --check public/design/st-01/prototype.js`: PASS. IDs únicos, destinos DOM, recursos locales y `git diff --check`: PASS.
- Primer intento HTTP bloqueado por el socket del sandbox. Reintento autorizado confirmó conexión rechazada: el servidor anterior estaba detenido; se restableció para presentar el prototipo. No interpretar esos intentos como PASS.
- Comprobación tras restablecer: HTML, CSS, JS y `landing/unnamed.webp` responden HTTP 200. Enlaces de revisión, evidencia y especificación: PASS.
- Sin navegador, capturas, build ni suites DB/HTTP/globales. No se verificó visualmente la nueva propuesta. La revisión anterior autorizada correspondía al HTML aportado.

## Límites y continuación

No se autentican usuarios ni se consulta información real. Las variantes son demostrativas; no se procesa contraseña contra un servidor. Recuperación/activación solo señalan navegación futura ST-02. Rollback acotado a los archivos nuevos de propuesta/pruebas y los registros de esta entrega; sin efecto sobre APIs, sesiones o datos.

Commit histórico de propuesta: `36fec26`, `feat(design): propose distinctive institutional sign-in`. La aprobación vigente de revisión 06 sustituye la espera de aprobación de este historial. Runtime de autenticación: no aplicable al cierre de diseño; continuar con T-UX-01-I después del commit de esta tarea.

Risk: none (prototipo aislado sin cambio de contratos, permisos, dependencias o autenticación reales).
