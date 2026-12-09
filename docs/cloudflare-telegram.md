# Telegram en la demo Cloudflare

La demo usa el bot exclusivo [@controlaistenciacloudflare_bot](https://t.me/controlaistenciacloudflare_bot), con webhook privado activo en Cloudflare. Se reutilizan el Portal Familiar, los enlaces de un solo uso y el outbox de Puerta. El bot del colegio y sus credenciales no se reutilizan. La vinculación del chat y la prueba de aviso real siguen pendientes.

## Activación

1. Crear un bot de demostración con [BotFather](https://t.me/BotFather), comando `/newbot`. Guardar su token en `.dev.vars`, variable `TELEGRAM_BOT_TOKEN`; no compartirlo en el chat ni subirlo a Git.
2. Verificar `getMe` y `getWebhookInfo` con ese token antes de modificar el bot. Si ya tiene un webhook de otra instalación, detener la activación. Confirmar que las tablas de la migración `057_telegram_gate_notifications` existen en la base de la demo.
3. Configurar en el Worker los secretos `TELEGRAM_BOT_TOKEN` y `TELEGRAM_WEBHOOK_SECRET` y los textos `TELEGRAM_BOT_USERNAME`, `TELEGRAM_DELIVERY_ENABLED_FROM` (instante de activación ISO con zona) y `TELEGRAM_NOTIFICATIONS_ENABLED=true`. Publicar únicamente en el Worker de la demo mediante el complemento de Cloudflare.
4. Registrar `setWebhook` en `https://demo.controldeasistenciampb.art/api/v1/integrations/telegram/webhook`, con `secret_token` igual al secreto del Worker, `allowed_updates: ["message"]` y `max_connections: 1`. Conservar las actualizaciones pendientes. No ejecutar el CLI de polling contra ese bot: Telegram no permite `getUpdates` mientras tiene un webhook activo.

## Recorrido para el docente

1. Iniciar sesión con el apoderado ficticio; abrir **Mis datos → Activar avisos en Telegram** y pulsar **Iniciar** en el bot. No basta con abrir Telegram: debe enviarse `/start` con el enlace del portal.
2. Confirmar que la suscripción aparece activa en el portal. Con el usuario de Puerta, verificar el QR de su estudiante ficticio y confirmar el ingreso.
3. Comprobar el aviso en el chat autorizado y el despacho `PROVIDER_ACCEPTED` en la base de la demo. Repetir el mismo QR: debe conservarse una asistencia y no crearse otro evento de ingreso para ese registro.
4. Enviar `/stop` al bot y comprobar la revocación. Un nuevo ingreso posterior no debe producir avisos a ese chat. Mantener las restricciones del horario y padrón anual; no cambiar registros para forzar la demostración.

## Funcionamiento y límites

El webhook exige su cabecera secreta, limita el cuerpo a 64 KiB y guarda el marcador de cada actualización en la misma transacción que la vinculación o revocación. Los reintentos simultáneos de una actualización se procesan una vez; actualizaciones diferentes no se descartan por llegar fuera de orden. Se reutiliza `telegram_bot_state` con una clave por actualización, sin migración adicional; estos marcadores se conservan en la demo.

Después de una confirmación de Puerta exitosa, `waitUntil` inicia un despacho sin retrasar la respuesta del lector. Se materializan hasta cinco eventos y se reclama uno por ejecución, con lease de 60 segundos y presupuesto de admisión de 25 segundos. Entre destinatarios, se reserva tiempo para la llamada de ocho segundos y el registro del resultado; el trabajo restante vuelve a los reintentos existentes. El cron de cada minuto sirve de recuperación y ejecuta Telegram y Brevo independientemente. Las correcciones de ingresos también se procesan por el cron.

Se revalidan el colegio, ingreso, cuenta, rol, vínculo y suscripción del destinatario mediante el consumidor existente. Los despachos aceptados se omiten en reintentos normales. Telegram no ofrece aquí una clave de idempotencia para `sendMessage`: una caída después de aceptar el mensaje y antes de guardar el resultado puede repetir el aviso. No se promete entrega exactamente una vez ni un plazo fijo de llegada.

Para detener envíos, cambiar `TELEGRAM_NOTIFICATIONS_ENABLED=false` en el Worker mediante el complemento y en la configuración local. El webhook devuelve 404 mientras el canal está apagado. Conservar las suscripciones y su historial. No es necesario modificar Brevo.

Referencia: [Telegram Bot API: webhooks y autenticación](https://core.telegram.org/bots/api#setwebhook).

## Apertura de Puerta en Cloudflare

El cron existente ejecuta `processScheduledGateOpening` con Hyperdrive y reloj real. Reutiliza `GateService.openDueGateDays`: solo abre turnos pendientes dentro del horario vigente, con calendario lectivo, colegio habilitado y año abierto; conserva los bloqueos e idempotencia existentes. Correo, Telegram y limpieza siguen ejecutándose aunque falle la apertura. No se requiere mantener el proceso Node `gate_closure_worker` para abrir turnos en Cloudflare. No se añade cierre automático en este cambio.

Evidencia local: adaptador2pruebas PASS, regresión del cron1prueba PASS, typecheck PASS, verificación independiente de configuración/aislamiento PASS. Ejecución del cron desplegado no comprobada.

El nombre mostrado en la activación y el aviso presenta la institución María Parado de Bellido para la identidad de demostración; otras instituciones conservan su nombre configurado. El padrón de la demo sigue siendo de prueba. En Puerta, un QR válido pasa automáticamente por la confirmación del servidor; el sonido y la vibración se emiten tras el registro exitoso cuando el dispositivo los admite. La búsqueda manual conserva la verificación y confirmación explícita. Un error de red mantiene la clave idempotente para reintentar. El QR no demuestra por sí solo la identidad física del portador.
