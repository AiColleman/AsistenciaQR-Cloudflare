# Fase 2 — Notificaciones en tiempo real por Telegram (Solo Puerta)

Rama: `codex/fase2-telegram` (worktree aislado `.private-storage/fase2-telegram` desde `beca139` / `origin/codex/piloto-ci-cd`). Bot: `@asitenciaqr_colegio_bot` (`/setjoingroups` `Disable`). Reversión: rama independiente, overlay Compose opt-in, bandera de fase y migración aditiva con `.down.sql`.

## Specs

- **S1.** «ya empecemos» / «el bot que funcione solo puerta» / `@asitenciaqr_colegio_bot`. Notificaciones en tiempo real de Fase 2 únicamente para eventos de **Puerta** (`GateEntryConfirmed.v1` y `GateEntryCorrected.v1`), sin notificaciones de Aula ni envío de historial previo a `deliveryEnabledFrom`.
- **S2.** «me refiero cuando armemos eso del telegram osea vamos a tora codigo siono, si no funciona como querem os como revertimos si tocamos codigo». Trabajo aislado en rama `codex/fase2-telegram` sin modificar `codex/piloto-ci-cd` ni `feature/fundacion-v3`; migración `057` estrictamente aditiva con `.down.sql` y hash en `db/automatic-migrations.sha256`; despliegue como servicio/overlay opt-in (`compose.telegram.yml`) e interruptor `TELEGRAM_NOTIFICATIONS_ENABLED`.
- **S3.** Suscripción verificada y revocable por apoderado (`T-F2-02`, `docs/17` §3): enlace `https://t.me/asitenciaqr_colegio_bot?start=<token>` generado solo para sesión `GUARDIAN` autenticada, token temporal de un solo uso guardado por hash SHA-256, asociación privada `guardian_id <-> chat_id` vía `getUpdates` y revocación/desvinculación cancelando entregas pendientes futuras.
- **S4.** Canal `TELEGRAM` y worker persistente (`T-F2-03/04`, `docs/17` §2-5): materialización desde `app.outbox_events` (`GateEntryConfirmed.v1`, `GateEntryCorrected.v1` posteriores a `deliveryEnabledFrom`) hacia `app.event_deliveries`, reclamo atómico con `OutboxService` (`FOR UPDATE SKIP LOCKED`, leases/fencing), revalidación en tiempo de despacho (`school.gate_enabled`, `gate_entry.status = 'ACTIVE'`, `guardian_student_links` `ACTIVE`, `guardian_telegram_subscriptions.status = 'ACTIVE'`), envío vía `TelegramNotificationChannel` con idempotencia por `(event_id, guardian_id)` en `app.telegram_notification_dispatches`, manejo de 403/429/5xx y bloqueo estricto `DISABLED_IN_PHASE1` en Fase 1.
- **S5.** Interfaz en Portal Familiar (`PortalProfileScreen.tsx`, `AGENTS.md`): preparar primero prototipo local en `public/design/st-26-telegram/` con brief en `design/ST-26/telegram-portal.md` para aprobación visual explícita del propietario antes de integrar en `src/ui/screens/family/PortalProfileScreen.tsx`.

## Tasks

- [x] **T1** · `S2` · Direct inline · Crear migración aditiva `057_telegram_gate_notifications.sql` + `.down.sql` + entrada en `db/automatic-migrations.sha256` y verificar `up`/`down`/retrocompatibilidad en PostgreSQL 18 aislado · Commit: `23fc52e`
- [x] **T2** · `S1, S3` · Direct inline · Implementar servicio de vinculación Telegram (`src/server/families/telegram_subscription_service.ts`), receptor de actualizaciones `/start` (`getUpdates`) y endpoints autenticados `/api/v1/portal/telegram` con pruebas unitarias + PostgreSQL · Commit: pendiente (este commit)
- [ ] **T3** · `S1, S4` · Direct inline · Extender `NotificationChannelTypeSchema` (`TELEGRAM`) y guardia Fase 1 en `NotificationDispatcher`, implementar `TelegramNotificationChannel` y `tools/telegram_notify_worker.ts` (solo Puerta + anti-replay `deliveryEnabledFrom` + revalidación de vínculo + idempotencia) con pruebas en PostgreSQL y mock HTTP · Commit: pendiente
- [ ] **T4** · `S2` · Direct inline · Agregar `telegram:notify:worker` en `package.json`, `Dockerfile`, `deploy/staging/compose.telegram.yml`, soporte en `deploy/staging/update.sh` y `.env.example`, verificando sintaxis/Compose · Commit: pendiente
- [ ] **T5** · `S5` · Direct inline · Preparar prototipo local en `public/design/st-26-telegram/` y brief `design/ST-26/telegram-portal.md` para aprobación visual explícita del propietario · Commit: pendiente
- [ ] **T6** · `S5` · Direct inline · Integrar estado/botón Telegram en `PortalProfileScreen.tsx` tras aprobación visual explícita del propietario y ejecutar verificación independiente de seguridad + pruebas de cierre · Commit: pendiente

## Log

- **L1 · 2026-12-06.** Solicitud verbatim: «ya empecemos», «solo quiero ver si esto de telegram falla como revertomos eso me preocupa», «me refiero cuando armemos eso del telegram osea vamos a tora codigo siono, si no funciona como querem os como revertimos si tocamos codigo», «el bot que funcione solo puerta», con captura de `@BotFather` confirmando `@asitenciaqr_colegio_bot` y `/setjoingroups` en `DISABLED`.
- **L2 · 2026-12-06.** Worktree aislado `.private-storage/fase2-telegram` creado en rama `codex/fase2-telegram` desde `beca139` (`origin/codex/piloto-ci-cd`). `npm run typecheck` base OK.
