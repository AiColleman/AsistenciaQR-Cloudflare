import { describe, expect, it, vi } from 'vitest';
import { readIdentityMailConfig } from '../../src/server/auth/identity_mail_config.js';
import { createBrevoSender } from '../../src/server/auth/identity_mail_brevo.js';
import type { RecoveryMail } from '../../src/server/auth/identity_mail_queue.js';

const env = {
  IDENTITY_MAIL_ENABLED: 'true', IDENTITY_MAIL_PROVIDER: 'brevo',
  IDENTITY_MAIL_KEY: Buffer.alloc(32, 3).toString('base64'),
  APP_URL: 'https://demo.example.test', BREVO_API_KEY: 'synthetic-api-key',
  BREVO_FROM: 'access@demo.example.test',
};
const message: RecoveryMail = {
  id: '9a6b832b-dd0a-4b1a-a007-bad477e24629', to: 'staff@example.test',
  token: 'a'.repeat(64), link: 'https://demo.example.test/access/recovery#synthetic',
  expiresAt: '2026-12-08T12:00:00Z', messageId: '<synthetic@example.test>',
};
function config() {
  const c = readIdentityMailConfig(env);
  if (c?.provider !== 'brevo') throw new Error('Brevo config required');
  return c;
}
describe('Brevo identity mail transport', () => {
  it('accepts Brevo without SMTP settings and rejects incomplete config safely', () => {
    expect(config().from).toBe(env.BREVO_FROM);
    for (const invalid of [{ BREVO_API_KEY: '' }, { BREVO_API_KEY: 'private\r\nvalue' }, { BREVO_FROM: 'private-invalid' }, { IDENTITY_MAIL_PROVIDER: 'unknown' }]) {
      expect(() => readIdentityMailConfig({ ...env, ...invalid })).toThrow();
      try { readIdentityMailConfig({ ...env, ...invalid }); } catch (e) { expect(String(e)).not.toContain('private'); }
    }
    expect(readIdentityMailConfig({ ...env, IDENTITY_MAIL_ENABLED: 'false' })).toBeUndefined();
  });
  it('sends recovery using the fixed HTTPS endpoint and stable retry identity', async () => {
    const send = vi.fn().mockResolvedValue(new Response(JSON.stringify({ messageId: '<accepted>' }), { status: 201 }));
    const sender = createBrevoSender(config(), send);
    await sender(message); await sender(message);
    expect(send.mock.calls[0][0]).toBe('https://api.brevo.com/v3/smtp/email');
    const request = send.mock.calls[0][1];
    expect(request.method).toBe('POST');
    expect(request.redirect).toBe('error');
    expect(request.headers['api-key']).toBe(env.BREVO_API_KEY);
    expect(request.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(request.body);
    expect(body).toMatchObject({ sender: { email: env.BREVO_FROM }, to: [{ email: message.to }], headers: { idempotencyKey: message.id } });
    expect(body.textContent).toContain(message.link);
    expect(send.mock.calls[1][1].body).toBe(request.body);
  });
  it('reuses the invitation HTML and canonical links', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    await createBrevoSender(config(), send)({ ...message, invitation: true, recipientName: 'Synthetic', schoolName: 'Demo' });
    const body = JSON.parse(send.mock.calls[0][1].body);
    expect(body.subject).toContain('Activa');
    expect(body.htmlContent).toContain(message.link);
    expect(body.htmlContent).toContain('https://demo.example.test/workspace/school-crest.png');
  });
  it.each([400, 401, 403, 429, 500, 302, 202])('sanitizes HTTP %s and allows the queue to retry', async status => {
    const send = vi.fn().mockResolvedValue(new Response('private-token-and-recipient', { status }));
    await expect(createBrevoSender(config(), send)(message)).rejects.toThrow('MAIL_TRANSPORT_UNAVAILABLE');
  });
  it('sanitizes network failures', async () => {
    const send = vi.fn().mockRejectedValue(new Error('private-api-key'));
    await expect(createBrevoSender(config(), send)(message)).rejects.toThrow(/^MAIL_TRANSPORT_UNAVAILABLE$/);
  });
  it('aborts stalled requests within the transport deadline', async () => {
    vi.useFakeTimers();
    try {
      const send = vi.fn((_url, init) => new Promise<Response>((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('private-timeout')));
      }));
      const pending = expect(createBrevoSender(config(), send)(message)).rejects.toThrow('MAIL_TRANSPORT_UNAVAILABLE');
      await vi.advanceTimersByTimeAsync(8000);
      await pending;
      expect(send.mock.calls[0][1].signal.aborted).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('treats only a documented idempotency duplicate as already accepted', async () => {
    const send = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'duplicate_parameter', message: 'idempotencyKey already used' }), { status: 400 }));
    await expect(createBrevoSender(config(), send)(message)).resolves.toBeUndefined();
    const wrong = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'duplicate_parameter', message: 'duplicate recipient' }), { status: 400 }));
    await expect(createBrevoSender(config(), wrong)(message)).rejects.toThrow('MAIL_TRANSPORT_UNAVAILABLE');
  });
});
