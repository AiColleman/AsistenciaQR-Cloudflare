# Paquete de ensayo ARM64

Este paquete ejecuta Next.js y el proceso de cierre de Puerta en la VM de aplicación. La base PostgreSQL permanece en la VM privada. El servicio de migración se ejecuta de forma puntual con otro usuario de base de datos.

## Compilar

Desde la raíz del repositorio, construir la imagen para la arquitectura de OCI. Docker compila Next.js en la arquitectura del constructor e instala las dependencias de ejecución para ARM64. Identificar cada imagen publicada por su commit y conservar el digest del registro.

```sh
docker buildx build --platform linux/arm64 --load -t asistenciaqr:staging .
```

En `JOSECHOCCE/AsistenciaQR`, un push a `codex/piloto-ci-cd` publica la imagen ARM64 privada en `ghcr.io/josechocce/asistenciaqr` después de que el CI termine correctamente. El resumen de GitHub Actions muestra el commit y el digest publicados. La etiqueta `staging` indica la última imagen publicada y la VM debe aplicar la referencia por digest.

El argumento opcional de compilación `FAMILY_FLYER_QR_ORIGIN` configura el dominio HTTPS de los QR familiares. El flujo de publicación del piloto usa `https://asistencia.menteclara.world`. Ese enlace dirige el navegador al formulario en `APP_URL` y conserva el código en el fragmento. Si se omite el argumento, los nuevos volantes usan `APP_URL` directamente. Los volantes ya guardados conservan el QR con el que se generaron.

## Configurar

| Variable | Valor esperado |
|---|---|
| `ASISTENCIAQR_IMAGE` | Imagen ARM64 aprobada. Para un despliegue desde el registro, indicar su digest. |
| `DATABASE_URL` | Conexión privada con el usuario de aplicación. La usan la web y el cierre. |
| `SESSION_SECRET` | Secreto estable del entorno. |
| `APP_URL` | Origen HTTPS habilitado para el ensayo. |
| `CREDENTIALS_HOST_DIR` | Directorio de carnets en APP. El valor por defecto es `/srv/asistenciaqr/credentials`. Crearlo antes de iniciar la web y permitir escritura al usuario UID 1000 de la imagen. |
| `WEB_BIND_IP` | `127.0.0.1` para el conector Cloudflare instalado en la VM. Para el balanceador, usar la IP privada de APP con acceso al puerto 3000 desde su grupo de seguridad. |

Guardar la configuración del ensayo en `/etc/asistenciaqr/staging.env` con acceso restringido.

```sh
docker compose --env-file /etc/asistenciaqr/staging.env -f deploy/staging/compose.yml config --quiet
docker compose --env-file /etc/asistenciaqr/staging.env -f deploy/staging/compose.yml up -d web gate-worker
```

## Revisar el esquema

Después de restaurar el respaldo sintético en la base aislada, suministrar `DATABASE_MIGRATION_URL` al servicio puntual. El comando por defecto muestra las migraciones aplicadas y pendientes.

```sh
docker compose --env-file /etc/asistenciaqr/staging.env -f deploy/staging/compose.yml run --rm -e DATABASE_MIGRATION_URL migrate
```

Cuando el entorno requiera aplicar migraciones, revisar su compatibilidad y contar con un respaldo verificado antes de definir el comando de actualización.

```sh
docker compose --env-file /etc/asistenciaqr/staging.env -f deploy/staging/compose.yml run --rm -e DATABASE_MIGRATION_URL migrate npm run db:migrate
```

Las dos instancias persistentes reciben las credenciales del usuario de aplicación. El secreto del migrador se suministra solo al servicio puntual.

## Habilitar el correo de identidad

El correo de invitaciones usa la migración 056 y el archivo adicional `compose.identity-mail.yml`. Conserva el freno automático para cambios de esquema. Para la primera activación, verifica un respaldo, revisa y aplica la migración pendiente y valida la imagen nueva por su digest con el procedimiento de actualización manual.

Guarda `IDENTITY_MAIL_KEY` y las variables SMTP descritas en [Correo de identidad](../../docs/24_correo_de_identidad.md) en `/etc/asistenciaqr/identity-mail.env` con permisos `0600` y propietario root. Valida la configuración con `docker compose config --quiet` para evitar mostrar credenciales. En Oracle instala el archivo adicional solo con la imagen que ya incluye el worker y con el esquema actualizado. El actualizador reconoce el archivo en `/etc/asistenciaqr/compose.identity-mail.yml` e incluye el worker de correo en la actualización y comprobación de servicios.

Emite una sola invitación de personal a un buzón de prueba antes de usar el servicio con cuentas reales. Confirma que el correo recibido abre el enlace directo del dominio público, que permite crear la contraseña y que volver a usarlo es rechazado.

## Habilitar notificaciones Telegram de Puerta (Fase 2)

Las notificaciones en tiempo real de Puerta usan la migración 057 y el archivo adicional `compose.telegram.yml` (totalmente reversible sin afectar Puerta ni Aula). Guarda `TELEGRAM_BOT_TOKEN` y `TELEGRAM_DELIVERY_ENABLED_FROM` (timestamp ISO con zona horaria posterior a los registros históricos) en `/etc/asistenciaqr/telegram.env` con permisos `0600` y propietario root. Valida con `docker compose --env-file ... -f deploy/staging/compose.yml -f deploy/staging/compose.telegram.yml config --quiet`. El actualizador reconoce `/etc/asistenciaqr/compose.telegram.yml` e incluye `telegram-notify-worker` en las comprobaciones de servicio. Para desactivar o revertir al instante sin redeploy, retira `/etc/asistenciaqr/compose.telegram.yml` y detén `telegram-notify-worker`.

## Activar la actualización automática

En APP, preparar el acceso de lectura a GHCR en `/etc/asistenciaqr/cd-registry`, de uso exclusivo de root. Ingresar el token de lectura en `docker login` por entrada estándar. Instalar `update.sh` como `/usr/local/sbin/asistenciaqr-staging-update` y las dos unidades `asistenciaqr-cd` en `/etc/systemd/system/`.

```sh
sudo systemctl daemon-reload
sudo systemctl start asistenciaqr-cd.service
sudo journalctl -u asistenciaqr-cd.service -n 30 --no-pager
sudo systemctl enable --now asistenciaqr-cd.timer
```

Antes de reemplazar los servicios, el actualizador comprueba que la imagen anterior esté disponible. Si falta, la descarga desde GHCR por su digest exacto. Si no puede recuperarla, pausa la actualización y conserva los servicios existentes. Conserva en GHCR las imágenes que correspondan a despliegues activos para que puedan recuperarse.

El actualizador guarda la nueva versión después de comprobar la web y una ejecución del cierre de Puerta. Si falla la comprobación, repone los dos servicios con la imagen anterior y deja el digest fallido en `/var/lib/asistenciaqr-cd/failed-digest`. Una imagen posterior puede actualizarse.

Para habilitar migraciones automáticas, instala el actualizador y la unidad actualizados y provisiona `/etc/asistenciaqr/migration.env` con el acceso de migración `DATABASE_MIGRATION_URL`, propiedad de root y permisos `0600`. La imagen debe incluir la suma SHA-256 de cada nueva migración en `db/automatic-migrations.sha256`. Agrega una suma solo tras verificar que el esquema nuevo es compatible con la versión en ejecución y que la imagen anterior puede seguir funcionando con él. El actualizador rechaza cambios a los archivos de migración existentes, comprueba qué migraciones están pendientes, ejecuta el respaldo cifrado configurado y verifica la base antes de arrancar la imagen nueva. Si falla un paso, conserva la imagen anterior. No ejecuta SQL de reversión automáticamente.

Se puede comprobar la actualización y la recuperación en un contenedor temporal con `docker run --rm --network none --pull never --entrypoint bash -v "$PWD/deploy/staging:/candidate:ro" postgres:18 /candidate/test-update.sh`.
