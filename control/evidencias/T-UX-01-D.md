# Evidencia T-UX-01-D — Propuesta de acceso, revisión 01

Estado: **REVIEW**, aprobación del propietario pendiente. Fecha: 2026-10-17, America/Lima. Rama `feature/fundacion-v3`. Implementación real T-UX-01-I no iniciada.

## Entrega y autorización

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

Commit de propuesta: `feat(design): propose distinctive institutional sign-in`; su identidad concreta se registra al crear el commit. Runtime de autenticación: no aplicable a esta tarea de diseño. Siguiente paso: aprobación o ajustes de la revisión 01, antes de T-UX-01-I.

Risk: none (prototipo aislado sin cambio de contratos, permisos, dependencias o autenticación reales).
