# Paquete de ensayo ARM64

Este paquete ejecuta Next.js y el proceso de cierre de Puerta en la VM de aplicación. La base PostgreSQL permanece en la VM privada. El servicio de migración se ejecuta de forma puntual con otro usuario de base de datos.

## Compilar

Desde la raíz del repositorio, construir la imagen para la arquitectura de OCI. Docker compila Next.js en la arquitectura del constructor e instala las dependencias de ejecución para ARM64. Identificar cada imagen publicada por su commit y conservar el digest del registro.

```sh
docker buildx build --platform linux/arm64 --load -t asistenciaqr:staging .
```

En `JOSECHOCCE/AsistenciaQR`, un push a `codex/piloto-ci-cd` publica la imagen ARM64 privada en `ghcr.io/josechocce/asistenciaqr` después de que el CI termine correctamente. El resumen de GitHub Actions muestra el commit y el digest publicados. La etiqueta `staging` indica la última imagen publicada y la VM debe aplicar la referencia por digest.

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
