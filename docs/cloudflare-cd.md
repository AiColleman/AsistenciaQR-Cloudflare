# Despliegue automático de la demo

El workflow de CI contiene un paso de despliegue preparado para los pushes de `feature/cloudflare-demo`. Está apagado hasta configurar la credencial y la variable de activación. El despliegue usa el mismo paquete que pasó tipos, pruebas, compilación y revisión de `_headers` en ese trabajo.

Antes de desplegar, `tools/check_cloudflare_deploy.mjs` comprueba la cuenta, el Worker, modo de producción, observabilidad con muestreo y redacción de URL (`redactQueryString`), 21 bindings (incluyendo `AI_GATEWAY_ID`), secretos declarados, recursos, cron, cola y configuración de archivos públicos. Si hay diferencias, termina con error. El paso de despliegue usa `cf deploy --prebuilt --mode production --no-provision`, sin `--force` y sin sustituir secretos.

Para activarlo se necesita un token de API dedicado con los permisos mínimos que permitan desplegar el Worker y actualizar los triggers existentes. Guardarlo como secreto de GitHub `CLOUDFLARE_DEMO_DEPLOY_TOKEN`; no copiarlo al repositorio ni al chat. Después de verificar el token y la configuración, establecer la variable de Actions `CLOUDFLARE_DEMO_DEPLOY_ENABLED` a `true`. La primera publicación requiere comprobar en Cloudflare el dominio, los 18 bindings, Queue, cron, Brevo, Telegram y la caché pública.

El token se expone solo al paso final, nunca a pull requests. El flujo serializa ejecuciones de la misma rama para que no se interrumpa un despliegue. La aplicación de demostración es el único destino configurado; el resto de ramas ejecuta CI sin desplegar.

Para detener el CD, cambiar `CLOUDFLARE_DEMO_DEPLOY_ENABLED` a `false`; los pasos de CI continúan ejecutándose. La conexión a Workers Builds no está configurada: el CI y el despliegue viven en un solo workflow de GitHub para que el despliegue espere a las comprobaciones.
