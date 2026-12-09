vi.mock('../../src/server/gate/gate_cloudflare.js', () => ({ processScheduledGateOpening: vi.fn().mockResolvedValue({total:0,opened:0}) }));
import { processScheduledGateOpening } from '../../src/server/gate/gate_cloudflare.js';
import { describe, expect, it, vi } from 'vitest';
const wiring = vi.hoisted(() => ({ schedule: undefined as unknown }));
vi.mock('vinext/server/fetch-handler', () => ({ default: { fetch: vi.fn() } }));
vi.mock('cloudflare:workers', () => ({ waitUntil: vi.fn() }));
vi.mock('../../src/server/auth/identity_mail_scheduled.js', () => ({ processScheduledIdentityMail: vi.fn().mockResolvedValue({ disabled: true }), processImmediateInvitationMail: vi.fn().mockResolvedValue({ disabled: true }) }));
vi.mock('../../src/server/operations/telegram_cloudflare.js', () => ({ withTelegramGateDelivery: (_next: unknown, schedule: unknown) => { wiring.schedule = schedule; return vi.fn(); }, processCloudflareTelegram: vi.fn().mockResolvedValue({ disabled: true }) }));
import worker from '../../src/worker.js';
import { processScheduledIdentityMail } from '../../src/server/auth/identity_mail_scheduled.js';
import { processCloudflareTelegram } from '../../src/server/operations/telegram_cloudflare.js';
import { waitUntil } from 'cloudflare:workers';
describe('scheduled integration isolation', () => {
  it('still attempts Telegram if mail fails, and mail if Telegram fails', async () => {
    expect(wiring.schedule).toBe(waitUntil);
    vi.mocked(processScheduledIdentityMail).mockRejectedValueOnce(new Error('private-mail-error'));
    await expect(worker.scheduled({}, {})).rejects.toThrow('SCHEDULED_DISPATCH_UNAVAILABLE');
    expect(processCloudflareTelegram).toHaveBeenCalledTimes(1);
    expect(processScheduledGateOpening).toHaveBeenCalledTimes(1);
    vi.mocked(processScheduledGateOpening).mockRejectedValueOnce(new Error('private-gate-error'));
    vi.mocked(processCloudflareTelegram).mockRejectedValueOnce(new Error('private-bot-error'));
    await expect(worker.scheduled({}, {})).rejects.toThrow('SCHEDULED_DISPATCH_UNAVAILABLE');
    expect(processScheduledIdentityMail).toHaveBeenCalledTimes(2);
  });
});
