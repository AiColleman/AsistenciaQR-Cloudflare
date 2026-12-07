# Handoff: demo de AsistenciaQR en Cloudflare

## Actualización: tarea 6.1 — 7 de diciembre de 2026

La demo funciona en https://demo.controldeasistenciampb.art/login. El dominio personalizado apunta al Worker `asistencia-escolar-v3`; Cloudflare administra DNS y certificado. La asociación y el cambio de `APP_URL` se realizaron mediante el complemento de Cloudflare, conservando el código desplegado y todos sus bindings.

- `cloudflare.config.ts` y el valor predeterminado del seeder usan el origen nuevo.
- HTTPS: login 200; API sin sesión 401; formulario vacío desde el origen permitido 422; origen ajeno 403. Las respuestas de identidad conservan `private, no-store`.
- Una cuenta ficticia de control completó login, consulta de sesión y logout con HTTP 200; las cookies llevan `Secure` y `HttpOnly`.
- `workers.dev/login` sigue disponible (200). Las escrituras autenticadas usan el origen canónico nuevo.
- Verificaciones: `npm run typecheck` y dos suites enfocadas de origen de autenticación (16 pruebas) aprobadas.

Siguiente tarea: 6.2 Brevo por API HTTPS; después 6.3 Telegram. Caché y CI/CD corresponden a la tarea 7; Workers AI, a la 8. Las secciones siguientes conservan el contexto histórico inicial.

Estado preparado el 7 de diciembre de 2026 para retomar el trabajo en otra sesión de Codex. Este documento registra las decisiones conversadas, el estado local observado y el trabajo pendiente. No significa que la aplicación ya esté migrada o desplegada.

## Decisiones acordadas

| Tema | Acuerdo actual |
|---|---|
| Alcance | Crear una copia privada e independiente para la demo, llamada `AsistenciaQR-Cloudflare`. No modificar ni desplegar desde el repositorio original. El sistema es independiente y no usa Oracle. |
| Base de partida | Repositorio `JOSECHOCCE/AsistenciaQR`, rama predeterminada observada `codex/piloto-ci-cd`. |
| Aplicación | Ejecutar web y API con Cloudflare Workers y reutilizar las pantallas existentes que sirvan para el recorrido. |
| Base de datos | Se reconsideró D1 porque el sistema ya usa PostgreSQL. La dirección elegida es Neon PostgreSQL conectado desde Workers mediante Hyperdrive. No migrar este flujo a D1 ni convertir sus consultas a SQLite. |
| Asistencia | Cada padrón corresponde a un año escolar. El mismo alumno no debe generar asistencias duplicadas al escanear dos veces el mismo QR para la misma sesión de asistencia. |
| Fotos | La función de fotos ya existe. Para Cloudflare, guardar archivos y miniaturas en R2 privado y mantener metadatos/versiones en PostgreSQL. Reutilizar la autorización existente; no publicar las fotos ni aplicarles caché pública. |
| Reportes | Al solicitar un reporte, encolar el trabajo con Cloudflare Queues. El consumidor consulta PostgreSQL mediante Hyperdrive, genera CSV, lo guarda en R2 y permite descargarlo desde la app con autorización. |
| Dominio y HTTPS | Probar primero con `workers.dev`. Si se requiere DNS propio, usar un subdominio exclusivo de `controldeasistenciampb.art`; el nombre concreto aún está por elegir. |
| Caché | Aplicarla solo a recursos públicos estáticos, por ejemplo CSS y logos. No cachear endpoints dinámicos de asistencia ni fotos privadas de alumnos. |
| Datos y secretos | Usar padrón ficticio y credenciales propias de la demo. No subir secretos al repositorio. Antes de activar R2, avisar si la cuenta exige habilitar cobros; mantener la demo dentro de las cuotas gratuitas. |
| Entrega continua | Adaptar CI/CD a la copia privada y conectar Workers Builds para desplegar con cada push, si la integración está disponible. Los despliegues deben apuntar solo a la copia Cloudflare. |

## Hallazgos verificados en el código

- La carga de fotos, miniaturas, versionado y URLs firmadas está implementada en `src/server/students/student_service.ts`.
- La migración `db/migrations/012_student_photos_schema.sql` almacena actualmente `image_data` y `thumbnail_data` como `BYTEA` en PostgreSQL. La adaptación debe cambiar el almacenamiento de bytes a objetos R2 y conservar en PostgreSQL la referencia y los metadatos.
- `src/server/students/image_sanitizer.ts` usa `sharp` para validar imágenes, retirar EXIF y crear miniaturas. `sharp` depende de binarios nativos; hay que comprobar o reemplazar esa parte por una solución compatible con Workers antes de considerar terminada la migración.
- El flujo prioritario de verificación es importar un padrón ficticio, escanear el QR de un alumno y comprobar en la base de datos que se guardó una sola asistencia. Después repetir el escaneo para confirmar que no duplica.

## Estado del repositorio al preparar este handoff

- La carpeta abierta es `C:\Users\yaran\Documents\antigravity\AsistenciaQR-Cloudflare` y contiene `.git`; no es una carpeta limpia que solo contenga el ZIP.
- La rama local observada es `feature/cloudflare-demo`. El remoto `origin` apunta al repositorio original para lectura y tiene el envío deshabilitado. No se confirmó ni configuró un remoto para `JOSECHOCCE/AsistenciaQR-Cloudflare`.
- `git status --short` mostró más de 1000 entradas. Revisar el estado antes de limpiar, cambiar remotos, crear commits o subir archivos; no hacer `reset`, borrar archivos ni extraer un ZIP encima de esta carpeta.
- El historial previo de Engram registra que `JOSECHOCCE/AsistenciaQR-Cloudflare` se creó como repositorio privado y que un remoto `demo` se configuró en un checkout `AsistenciaQR-actualizado`. Ese checkout ya no existe dentro de esta carpeta. En el checkout raíz actual, `origin` apunta al repositorio fuente con push deshabilitado y no aparece el remoto `demo`; verificar la copia y el destino antes de subir.
- El historial previo de Engram registra la creación de D1 `asistenciaqr-cloudflare-demo`, Queue `asistenciaqr-cloudflare-reports` y bucket R2 Standard `asistenciaqr-cloudflare-demo-reports`. Su estado actual y la facturación no se comprobaron en esta revisión; verificar antes de reutilizar recursos. No borrar D1 automáticamente aunque la arquitectura elegida ahora sea Neon + Hyperdrive.
- No se realizó push ni despliegue a Cloudflare en esta revisión.
- El ZIP de GitHub es una instantánea de una rama: no trae historial ni las demás ramas. Para conservar historial y separar correctamente la copia, conviene clonar `codex/piloto-ci-cd` en un directorio limpio y conectar esa copia al nuevo repositorio privado. Si se usa el ZIP, extraerlo en una carpeta vacía y crear un repositorio Git nuevo; no se conservará el historial.
- El CI existente revisado pertenece al repositorio fuente y su despliegue de staging apunta a OCI/GHCR. No hay una configuración de Wrangler/Workers verificada ni un pipeline de Cloudflare confirmado en esta copia.

## Trabajo pendiente, en orden

1. **Aislar la copia y el repositorio:** revisar el estado Git actual; partir de la rama `codex/piloto-ci-cd` en una copia limpia; verificar o crear el destino privado `JOSECHOCCE/AsistenciaQR-Cloudflare`; nunca enviar cambios al repositorio original.
2. **Demostrar asistencia de punta a punta:** usar padrón ficticio; validar año escolar, lectura del QR, persistencia y deduplicación. Esta es la primera prueba funcional que pidió el usuario.
3. **Adaptar aplicación y PostgreSQL a Workers:** mantener PostgreSQL con Neon + Hyperdrive; revisar dependencias y ejecución de Next.js/API en Workers sin romper las pantallas reutilizadas.
4. **Mover fotos a R2:** almacenar original y miniatura con claves versionadas; dejar metadatos en PostgreSQL; conservar el acceso autenticado y los enlaces firmados de vencimiento corto; resolver `sharp` con una alternativa probada compatible con el runtime.
5. **Implementar reportes asíncronos:** productor de Queue, consumidor, consulta de asistencias en PostgreSQL/Hyperdrive, CSV en R2 y descarga autenticada desde la app.
6. **Integrar servicios externos:** Brevo mediante su API HTTPS y su clave como secreto de Worker; Telegram para avisar al padre en tiempo real, con el token del bot como secreto y el flujo de webhook/configuración pendiente de validar. No reutilizar credenciales de Oracle.
7. **Revisar las guías del curso para IA:** identificar qué función de IA solicitan realmente y acordar alcance antes de implementarla. La función concreta de IA todavía no está definida en este handoff.
8. **CI/CD, dominio y operación:** enlazar la copia privada con Workers Builds si está disponible; probar HTTPS en `workers.dev`; luego configurar el subdominio exclusivo si corresponde; aplicar caché solo a CSS/logos; verificar costos/cuotas antes de habilitar productos.
9. **Ensayo docente:** documentar cómo cargar el padrón ficticio, escanear dos veces, revisar la única asistencia, solicitar el reporte y comprobar el mensaje de Queue, el objeto CSV en R2 y su descarga.

## Engram

El usuario eligió el proyecto `asistenciaqr-cloudflare`. Se ejecutó `engram init asistenciaqr-cloudflare` desde este workspace y luego `mem_current_project` devolvió el proyecto único `asistenciaqr-cloudflare` con origen `config` y esta carpeta como ruta. Los acuerdos actuales quedaron guardados en Engram bajo el tema `demo/cloudflare-architecture`. Esta inicialización fija el ámbito futuro; no mueve observaciones anteriores.

Al retomar, comprobar el proyecto con `mem_current_project` antes de leer o guardar memoria. El registro nuevo indica que la tarea antigua todavía incluye D1/SQLite; reconciliar esa especificación con la decisión posterior Neon + Hyperdrive antes de implementar.

## Mensaje para pegar en la nueva sesión

> Leé `docs/26_handoff_demo_cloudflare.md` y las instrucciones `AGENTS.md` de esta carpeta. Primero resolvé Engram para este workspace y guardá los acuerdos bajo `asistenciaqr-cloudflare` solo cuando el proyecto se resuelva de forma única. No toques ni despliegues el repositorio original. Antes de modificar archivos o Git, revisá el estado local, porque el handoff registra muchas entradas en `git status`. Empezá por verificar el flujo de padrón ficticio → escaneo QR → una sola asistencia en PostgreSQL. Luego proponé el siguiente paso de migración a Workers + Neon/Hyperdrive, R2 y Queues.
