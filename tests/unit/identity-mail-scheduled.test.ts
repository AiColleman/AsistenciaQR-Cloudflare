import { describe, expect, it, vi } from 'vitest';
import { processImmediateInvitationMail, processScheduledIdentityMail } from '../../src/server/auth/identity_mail_scheduled.js';
import { withImmediateInvitationMail } from '../../src/server/auth/identity_mail_immediate.js';

const env = {
  IDENTITY_MAIL_ENABLED: 'true', IDENTITY_MAIL_PROVIDER: 'brevo',
  IDENTITY_MAIL_KEY: Buffer.alloc(32, 3).toString('base64'),
  APP_URL: 'https://demo.example.test', BREVO_API_KEY: 'synthetic-api-key',
  BREVO_FROM: 'access@demo.example.test', HYPERDRIVE: { connectionString: 'synthetic-connection' },
};
function fixture() {
  const claim = { id: '9a6b832b-dd0a-4b1a-a007-bad477e24629', owner: 'synthetic', fence: '1', attempts: 1 };
  const queue = {
    claim: vi.fn().mockResolvedValue(claim),
    prepare: vi.fn().mockResolvedValue({ id: claim.id }),
    acknowledge: vi.fn().mockResolvedValue(true), fail: vi.fn().mockResolvedValue(true),
  };
  const pool = { end: vi.fn().mockResolvedValue(undefined) };
  const dependencies = {
    poolFactory: vi.fn().mockReturnValue(pool),
    queueFactory: vi.fn().mockReturnValue(queue),
    senderFactory: vi.fn().mockReturnValue(vi.fn().mockResolvedValue(undefined)),
  };
  return { queue, pool, dependencies };
}
describe('scheduled identity mail dispatcher', () => {
  it('does not connect or send until explicitly enabled', async () => {
    const { dependencies } = fixture();
    expect(await processScheduledIdentityMail({}, dependencies)).toEqual({ disabled: true });
    expect(dependencies.poolFactory).not.toHaveBeenCalled();
  });
  it('bounds a batch, forwards invitation opt-in and closes the pool', async () => {
    const { dependencies, queue, pool } = fixture();
    expect(await processScheduledIdentityMail({ ...env, STAFF_INVITATION_MAIL_ENABLED: 'true' }, dependencies)).toEqual({ sent: 5 });
    expect(queue.claim).toHaveBeenCalledTimes(5);
    expect(dependencies.poolFactory).toHaveBeenCalledWith('synthetic-connection');
    expect(dependencies.queueFactory.mock.calls[0][2]).toBe(true);
    expect(pool.end).toHaveBeenCalledOnce();
  });
  it('stops on idle with invitations excluded by default', async () => {
    const { dependencies, queue } = fixture();
    queue.claim.mockResolvedValue(undefined);
    expect(await processScheduledIdentityMail(env, dependencies)).toEqual({});
    expect(queue.claim).toHaveBeenCalledOnce();
    expect(dependencies.queueFactory.mock.calls[0][2]).toBe(false);
  });
  it('records sanitized retry outcomes on provider failures', async () => {
    const { dependencies, queue } = fixture();
    queue.claim.mockResolvedValueOnce({ id: 'job', owner: 'owner', fence: '1', attempts: 1 }).mockResolvedValue(undefined);
    dependencies.senderFactory.mockReturnValue(vi.fn().mockRejectedValue(new Error('private-key')));
    expect(await processScheduledIdentityMail(env, dependencies)).toEqual({ retry: 1 });
    expect(queue.fail.mock.calls[0][1]).toBe('SMTP_UNAVAILABLE');
    expect(queue.acknowledge).not.toHaveBeenCalled();
  });
  it('releases resources even when claiming fails', async () => {
    const { dependencies, queue, pool } = fixture();
    queue.claim.mockRejectedValue(new Error('database'));
    await expect(processScheduledIdentityMail(env, dependencies)).rejects.toThrow('database');
    expect(pool.end).toHaveBeenCalledOnce();
  });
  it('claims only the requested invitation and performs at most one delivery', async () => {
    const { dependencies, queue, pool } = fixture();
    const invitationId = 'e29a1350-a431-4b41-a002-e25d2d2712e3';
    expect(await processImmediateInvitationMail({ ...env, STAFF_INVITATION_MAIL_ENABLED: 'true' }, invitationId, dependencies)).toEqual({ sent: 1 });
    expect(queue.claim).toHaveBeenCalledOnce();
    expect(queue.claim).toHaveBeenCalledWith(expect.any(String), invitationId);
    expect(dependencies.queueFactory.mock.calls[0][2]).toBe(true);
    expect(pool.end).toHaveBeenCalledOnce();
  });
});

describe('immediate invitation mail', () => {
  it('schedules the existing dispatcher after a successful invitation without delaying its response', async () => {
    const pending: Promise<unknown>[] = [];
    const deliver = vi.fn().mockResolvedValue({ sent: 1 });
    const invitationId = 'e29a1350-a431-4b41-a002-e25d2d2712e3';
    const body = JSON.stringify({ resourceId: invitationId });
    const next = vi.fn().mockResolvedValue(new Response(body, { status: 201 }));
    const fetch = withImmediateInvitationMail(next, p => pending.push(p), deliver);
    const enabled = { ...env, STAFF_INVITATION_MAIL_ENABLED: 'true' };
    const response = await fetch(new Request('https://demo.example.test/api/v1/staff/invitations?schoolId=demo', { method: 'POST' }), enabled);
    expect(response.status).toBe(201);
    expect(await response.text()).toBe(body);
    expect(pending).toHaveLength(1);
    await Promise.all(pending);
    expect(deliver).toHaveBeenCalledOnce();
    expect(deliver).toHaveBeenCalledWith(enabled, invitationId);
  });

  it('does not dispatch for failed, unrelated or disabled requests', async () => {
    const pending: Promise<unknown>[] = [];
    const deliver = vi.fn().mockResolvedValue({});
    const next = vi.fn().mockResolvedValueOnce(new Response(null, { status: 409 })).mockResolvedValue(new Response(null, { status: 201 }));
    const fetch = withImmediateInvitationMail(next, p => pending.push(p), deliver);
    const enabled = { ...env, STAFF_INVITATION_MAIL_ENABLED: 'true' };
    await fetch(new Request('https://demo.example.test/api/v1/staff/invitations', { method: 'POST' }), enabled);
    await fetch(new Request('https://demo.example.test/api/v1/staff/invitations', { method: 'GET' }), enabled);
    await fetch(new Request('https://demo.example.test/api/v1/me', { method: 'POST' }), enabled);
    await fetch(new Request('https://demo.example.test/api/v1/staff/invitations', { method: 'POST' }), env);
    expect(pending).toHaveLength(0);
    expect(deliver).not.toHaveBeenCalled();
  });
});
