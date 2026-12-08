# CI de la demo Cloudflare

El workflow `.github/workflows/ci.yml` valida únicamente `JOSECHOCCE/AsistenciaQR-Cloudflare`. Está activo y su [primera ejecución automática verificada](https://github.com/JOSECHOCCE/AsistenciaQR-Cloudflare/actions/runs/47969489248) terminó correctamente en Ubuntu 24.04 y Node 24.22.3: instalación, tipos, 174 pruebas de backend, compilación del Worker y política de caché.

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

El bloqueo inicial era la activación del repositorio, aunque el workflow individual figuraba como activo. El propietario lo resolvió con Enable Actions on this repository. No fue necesario ampliar los permisos de lectura del workflow. El complemento permite consultar ejecuciones y resultados; la tarea 7.2 quedó cerrada con evidencia remota e independiente. El despliegue automático sigue pendiente en 7.3.
