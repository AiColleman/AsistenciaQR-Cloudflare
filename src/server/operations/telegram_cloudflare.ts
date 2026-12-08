import { randomUUID, timingSafeEqual } from 'node:crypto';
import type { Pool } from 'pg';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';
import { readTelegramWorkerConfig, type TelegramWorkerConfig } from '../families/telegram_config.js';
import { TelegramSubscriptionService, type TelegramIncomingUpdate } from '../families/telegram_subscription_service.js';
import { TelegramGateNotificationRunner, createTelegramFetchTransport } from './telegram_gate_worker.js';

interface Dependencies {
  poolFactory: (connection: string) => Pool;
  runnerFactory: (pool: Pool, config: TelegramWorkerConfig) => Pick<TelegramGateNotificationRunner, 'materializePendingGateDeliveries' | 'processPendingGateDeliveries'>;
  subscriptionFactory: (pool: Pool) => Pick<TelegramSubscriptionService, 'processTelegramUpdate'>;
}
const defaults: Dependencies = {
  poolFactory: createHyperdrivePool,
  runnerFactory: (pool, config) => new TelegramGateNotificationRunner(pool, config, createTelegramFetchTransport(config)),
  subscriptionFactory: pool => new TelegramSubscriptionService(pool),
};
function configFor(env: CloudflareRuntimeEnv) {
  const strings = Object.fromEntries(Object.entries(env).filter((p): p is [string, string] => typeof p[1] === 'string'));
  const config = readTelegramWorkerConfig({ ...strings, NODE_ENV: 'production' });
  if (config && (!env.HYPERDRIVE?.connectionString || config.apiBaseUrl !== 'https://api.telegram.org')) throw new Error('TELEGRAM_RUNTIME_CONFIG_INVALID');
  return config;
}
export async function processCloudflareTelegram(env: CloudflareRuntimeEnv, dependencies = defaults): Promise<Record<string, number | boolean>> {
  const config = configFor(env);
  if (!config) return { disabled: true };
  const deadlineMs = Date.now() + 25_000;
  const pool = dependencies.poolFactory(env.HYPERDRIVE!.connectionString);
  try {
    const runner = dependencies.runnerFactory(pool, config);
    await runner.materializePendingGateDeliveries(5);
    return await runner.processPendingGateDeliveries({ workerId: randomUUID(), limit: 1, leaseSeconds: 60, deadlineMs });
  } finally { await pool.end(); }
}
const reply = (status: number, body: unknown = { ok: true }) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } });

export async function handleTelegramWebhook(request: Request, env: CloudflareRuntimeEnv, dependencies = defaults): Promise<Response> {
  if (env.TELEGRAM_NOTIFICATIONS_ENABLED !== 'true') return reply(404);
  if (request.method !== 'POST') return reply(405);
  const expected = env.TELEGRAM_WEBHOOK_SECRET;
  const provided = request.headers.get('x-telegram-bot-api-secret-token') || '';
  if (typeof expected !== 'string' || !/^[A-Za-z0-9_-]{32,256}$/.test(expected)) return reply(503);
  if (Buffer.byteLength(provided) !== Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) return reply(403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
  let update: TelegramIncomingUpdate;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 65536) { await reader.cancel(); return reply(413); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    update = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!update || !Number.isSafeInteger(update.update_id) || update.update_id < 0) return reply(400);
  } catch { return reply(400); }
  let pool: Pool | undefined;
  try {
    const config = configFor(env)!;
    pool = dependencies.poolFactory(env.HYPERDRIVE!.connectionString);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL lock_timeout = '1s'");
      await client.query("SET LOCAL statement_timeout = '5s'");
      const botKey = `webhook:${config.botUsername}:${update.update_id}`;
      await client.query('INSERT INTO app.telegram_bot_state (bot_key, last_update_id) VALUES ($1, -1) ON CONFLICT (bot_key) DO NOTHING', [botKey]);
      const state = await client.query('SELECT last_update_id FROM app.telegram_bot_state WHERE bot_key = $1 FOR UPDATE', [botKey]);
      if (Number(state.rows[0].last_update_id) >= update.update_id) { await client.query('COMMIT'); return reply(200); }
      const outcome = await dependencies.subscriptionFactory(pool).processTelegramUpdate(update, client);
      await client.query('UPDATE app.telegram_bot_state SET last_update_id = $2, updated_at = NOW() WHERE bot_key = $1', [botKey, update.update_id]);
      await client.query('COMMIT');
      return reply(200, outcome.action === 'IGNORED' ? { ok: true } : { method: 'sendMessage', chat_id: outcome.chatId, text: outcome.text, protect_content: true });
    } catch { await client.query('ROLLBACK'); return reply(503); }
    finally { client.release(); }
  } catch { return reply(503); }
  finally { await pool?.end(); }
}

export function withTelegramGateDelivery(
  next: (request: Request, env: CloudflareRuntimeEnv, context?: unknown) => Promise<Response>,
  schedule: (promise: Promise<unknown>) => void,
  deliver: typeof processCloudflareTelegram = processCloudflareTelegram,
) {
  return async (request: Request, env: CloudflareRuntimeEnv, context?: unknown): Promise<Response> => {
    const path = new URL(request.url).pathname;
    if (path === '/api/v1/integrations/telegram/webhook') return handleTelegramWebhook(request, env);
    const response = await next(request, env, context);
    if (env.TELEGRAM_NOTIFICATIONS_ENABLED === 'true' && request.method === 'POST' && response.ok &&
      (/^\/api\/v1\/gate\/previews\/[^/]+\/confirm$/.test(path) || path === '/api/v1/gate/closed-arrivals')) {
      schedule(deliver(env).catch(() => { console.error('TELEGRAM_DISPATCH_UNAVAILABLE'); }));
    }
    return response;
  };
}
