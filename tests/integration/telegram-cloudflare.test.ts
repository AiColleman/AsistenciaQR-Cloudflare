import { afterAll, describe, expect, it, vi } from 'vitest';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { handleTelegramWebhook } from '../../src/server/operations/telegram_cloudflare.js';

const connection = process.env.TELEGRAM_TEST_DATABASE_URL;
if (!connection || !['localhost', '127.0.0.1'].includes(new URL(connection).hostname)) throw new Error('A dedicated local TELEGRAM_TEST_DATABASE_URL is required');
const pool = new Pool({ connectionString: connection });
afterAll(async () => { await pool.end(); });
function fixture() {
  const username = `test_${randomUUID().replaceAll('-', '').slice(0, 15)}_bot`;
  const env = { TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_USERNAME: username,
    TELEGRAM_BOT_TOKEN: '123456:synthetic_token_for_tests_1234', TELEGRAM_DELIVERY_ENABLED_FROM: '2026-12-07T00:00:00Z',
    TELEGRAM_WEBHOOK_SECRET: 'synthetic_webhook_secret_123456789', HYPERDRIVE: { connectionString: connection! } };
  const processTelegramUpdate = vi.fn().mockResolvedValue({ action: 'IGNORED' as const });
  const dependencies = { poolFactory: (url: string) => new Pool({ connectionString: url }),
    runnerFactory: () => { throw new Error('Not used'); }, subscriptionFactory: () => ({ processTelegramUpdate }) };
  const request = (id = 10) => new Request('https://demo.example.test/api/v1/integrations/telegram/webhook', { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET }, body: JSON.stringify({ update_id: id }) });
  return { env, dependencies, request, processTelegramUpdate, key: `webhook:${username}:10` };
}
describe('Telegram webhook PostgreSQL atomicity', () => {
  it('processes concurrent retries once and accepts a different out-of-order update', async () => {
    const f = fixture();
    const results = await Promise.all([handleTelegramWebhook(f.request(), f.env, f.dependencies), handleTelegramWebhook(f.request(), f.env, f.dependencies)]);
    expect(results.map(r => r.status)).toEqual([200, 200]);
    expect(f.processTelegramUpdate).toHaveBeenCalledOnce();
    expect((await pool.query('SELECT last_update_id FROM app.telegram_bot_state WHERE bot_key=$1', [f.key])).rows[0].last_update_id).toBe('10');
    expect((await handleTelegramWebhook(f.request(9), f.env, f.dependencies)).status).toBe(200);
    expect(f.processTelegramUpdate).toHaveBeenCalledTimes(2);
  });
  it('rolls back the update marker when processing fails, allowing a retry', async () => {
    const f = fixture();
    f.processTelegramUpdate.mockRejectedValueOnce(new Error('synthetic failure'));
    expect((await handleTelegramWebhook(f.request(), f.env, f.dependencies)).status).toBe(503);
    expect((await pool.query('SELECT last_update_id FROM app.telegram_bot_state WHERE bot_key=$1', [f.key])).rows).toHaveLength(0);
    expect((await handleTelegramWebhook(f.request(), f.env, f.dependencies)).status).toBe(200);
    expect(f.processTelegramUpdate).toHaveBeenCalledTimes(2);
  });
});
