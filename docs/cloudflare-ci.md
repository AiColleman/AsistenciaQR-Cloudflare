# CI de la demo Cloudflare

El workflow `.github/workflows/ci.yml` valida únicamente `JOSECHOCCE/AsistenciaQR-Cloudflare`. El primer push no inició ninguna ejecución porque Actions no estaba habilitado en el repositorio. El propietario ya pulsó Enable Actions on this repository; se está comprobando una nueva ejecución automática.

## Qué comprueba

1. Instala las versiones de `package-lock.json` con `npm ci` en Ubuntu 24.04 y Node 24.
2. Genera los tipos de rutas con `vinext typegen` antes de comprobar TypeScript en un checkout limpio.
3. Ejecuta contratos HTTP de backend y adaptadores de Workers, R2/Queues, Brevo y Telegram con dependencias aisladas. No ejecuta pruebas de interfaz ni conecta bases de datos reales.
4. Compila con `npm run build:vinext` y comprueba que exista el módulo del Worker y que su paquete conserve `public/_headers` sin cambios.

El workflow se declara para pushes, pull requests y ejecución manual. Usa permisos de lectura, caché de npm y cancelación de ejecuciones anteriores de la misma referencia. No recibe credenciales de la demo, no publica imágenes y no despliega. El despliegue corresponde a la tarea 7.3.

## Dónde comprobarlo

- [Ejecuciones de CI](https://github.com/JOSECHOCCE/AsistenciaQR-Cloudflare/actions/workflows/ci.yml).
- [Permisos de Actions del repositorio privado](https://github.com/JOSECHOCCE/AsistenciaQR-Cloudflare/settings/actions).

Si no aparece una ejecución, comprobar que Actions esté permitido para este repositorio y que la política permita `actions/checkout` y `actions/setup-node`. No cambiar políticas del repositorio original. Para una ejecución manual, elegir la rama `feature/cloudflare-demo`.

El complemento conectado permite leer ejecuciones y workflows, pero rechazó la consulta del endpoint de permisos de Actions. Hasta comprobar la configuración y observar una ejecución exitosa, la tarea 7.2 permanece pendiente de aceptación remota; las comprobaciones locales no reemplazan ese resultado.
