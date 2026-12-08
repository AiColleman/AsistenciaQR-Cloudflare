import { describe, expect, it, vi } from 'vitest';
import type { Pool } from 'pg';
const runtime = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock('../../src/server/db/cloudflare_env.js', () => ({ getCloudflareEnv: () => runtime.env, scheduleBackgroundTask: vi.fn() }));
import { handleTelegramWebhook, processCloudflareTelegram, withTelegramGateDelivery } from '../../src/server/operations/telegram_cloudflare.js';
import { isTelegramNotificationsEnabled, readTelegramBotPublicUsername } from '../../src/server/families/telegram_config.js';

const env = {
  TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_USERNAME: 'demo_test_bot',
  TELEGRAM_BOT_TOKEN: '123456:synthetic_token_for_tests_1234',
  TELEGRAM_DELIVERY_ENABLED_FROM: '2026-12-07T00:00:00Z',
  TELEGRAM_WEBHOOK_SECRET: 'synthetic_webhook_secret_123456789',
  HYPERDRIVE: { connectionString: 'synthetic-connection' },
};
function fixture(lastUpdateId = 0) {
  const query = vi.fn(async (sql: string) => ({ rows: sql.startsWith('SELECT last_update_id') ? [{ last_update_id: lastUpdateId }] : [] }));
  const client = { query, release: vi.fn() };
  const pool = { query, connect: vi.fn().mockResolvedValue(client), end: vi.fn().mockResolvedValue(undefined) };
  const runner = { materializePendingGateDeliveries: vi.fn().mockResolvedValue(1), processPendingGateDeliveries: vi.fn().mockResolvedValue({ messagesAccepted: 1 }) };
  const subscription = { processTelegramUpdate: vi.fn().mockResolvedValue({ action: 'LINKED', chatId: 1234, text: 'Linked' }) };
  return { pool, client, runner, subscription, dependencies: {
    poolFactory: vi.fn(() => pool as unknown as Pool), runnerFactory: vi.fn(() => runner), subscriptionFactory: vi.fn(() => subscription),
  } };
}
function request(body: unknown = { update_id: 1, message: { chat: { id: 1234, type: 'private' }, text: '/start synthetic' } }, secret = env.TELEGRAM_WEBHOOK_SECRET) {
  return new Request('https://demo.example.test/api/v1/integrations/telegram/webhook', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(body),
  });
}
describe('Cloudflare Telegram adapters', () => {
  it('uses current Worker bindings for portal status and bot links', () => {
    runtime.env = { TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_USERNAME: 'demo_test_bot' };
    expect(isTelegramNotificationsEnabled()).toBe(true);
    expect(readTelegramBotPublicUsername()).toBe('demo_test_bot');
    runtime.env = {};
  });
  it('does not connect until explicitly enabled', async () => {
    const f = fixture();
    expect(await processCloudflareTelegram({}, f.dependencies)).toEqual({ disabled: true });
    expect((await handleTelegramWebhook(request(), {}, f.dependencies)).status).toBe(404);
    expect(f.dependencies.poolFactory).not.toHaveBeenCalled();
  });
  it('rejects untrusted, invalid and oversized webhook requests before connecting', async () => {
    const f = fixture();
    expect((await handleTelegramWebhook(request({}, 'wrong'), env, f.dependencies)).status).toBe(403);
    expect((await handleTelegramWebhook(request({ update_id: '1' }), env, f.dependencies)).status).toBe(400);
    expect((await handleTelegramWebhook(request({ update_id: 1, text: 'x'.repeat(66000) }), env, f.dependencies)).status).toBe(413);
    expect(f.dependencies.poolFactory).not.toHaveBeenCalled();
  });
  it('commits linking and update deduplication together before returning a private confirmation', async () => {
    const f = fixture();
    const res = await handleTelegramWebhook(request(), env, f.dependencies);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ method: 'sendMessage', chat_id: 1234, text: 'Linked', protect_content: true });
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(f.subscription.processTelegramUpdate.mock.calls[0][1]).toBe(f.client);
    expect(f.client.query.mock.calls.map(c => c[0])).toContain('COMMIT');
    expect(f.client.query.mock.calls.some(c => c[0].includes('FOR UPDATE'))).toBe(true);
    expect(f.client.release).toHaveBeenCalledOnce();
    expect(f.pool.end).toHaveBeenCalledOnce();
  });
  it('ignores repeated updates and rolls back failures without leaking details', async () => {
    const duplicate = fixture(1);
    expect((await handleTelegramWebhook(request(), env, duplicate.dependencies)).status).toBe(200);
    expect(duplicate.subscription.processTelegramUpdate).not.toHaveBeenCalled();
    const failed = fixture();
    failed.subscription.processTelegramUpdate.mockRejectedValue(new Error('private-token'));
    const res = await handleTelegramWebhook(request(), env, failed.dependencies);
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('private-token');
    expect(failed.client.query.mock.calls.map(c => c[0])).toContain('ROLLBACK');
    expect(failed.pool.end).toHaveBeenCalledOnce();
  });
  it('claims one delivery with a deadline, never polls and always closes the pool', async () => {
    const f = fixture();
    expect(await processCloudflareTelegram(env, f.dependencies)).toEqual({ messagesAccepted: 1 });
    expect(f.runner.materializePendingGateDeliveries).toHaveBeenCalledWith(5);
    expect(f.runner.processPendingGateDeliveries).toHaveBeenCalledWith(expect.objectContaining({ limit: 1, leaseSeconds: 60, deadlineMs: expect.any(Number) }));
    expect(f.pool.end).toHaveBeenCalledOnce();
    f.runner.materializePendingGateDeliveries.mockRejectedValue(new Error('db'));
    await expect(processCloudflareTelegram(env, f.dependencies)).rejects.toThrow();
    expect(f.pool.end).toHaveBeenCalledTimes(2);
  });
  it('schedules delivery only after a successful gate write and preserves its response', async () => {
    const pending: Promise<unknown>[] = [];
    const deliver = vi.fn().mockResolvedValue({});
    const next = vi.fn().mockResolvedValue(new Response('committed', { status: 201 }));
    const fetch = withTelegramGateDelivery(next, p => pending.push(p), deliver);
    const req = new Request('https://demo.example.test/api/v1/gate/previews/id/confirm', { method: 'POST' });
    const res = await fetch(req, env);
    expect(res.status).toBe(201);
    expect(await res.text()).toBe('committed');
    await Promise.all(pending);
    expect(deliver).toHaveBeenCalledOnce();
    next.mockResolvedValueOnce(new Response('rejected', { status: 409 }));
    await fetch(req, env);
    await fetch(new Request('https://demo.example.test/api/v1/me'), env);
    expect(deliver).toHaveBeenCalledOnce();
  });
});
