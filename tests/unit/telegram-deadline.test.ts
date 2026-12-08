import { describe, expect, it, vi } from 'vitest';
import type { Pool } from 'pg';
const outbox = vi.hoisted(() => ({ claimDeliveries: vi.fn(), failDelivery: vi.fn(), acknowledgeDelivery: vi.fn() }));
vi.mock('../../src/server/operations/outbox_service.js', () => ({ OutboxService: class {
  claimDeliveries = outbox.claimDeliveries; failDelivery = outbox.failDelivery; acknowledgeDelivery = outbox.acknowledgeDelivery;
} }));
import { TelegramGateNotificationRunner } from '../../src/server/operations/telegram_gate_worker.js';
describe('Telegram recipient deadline', () => {
  it('defers unsent recipients through the fenced retry path when time is exhausted', async () => {
    outbox.claimDeliveries.mockResolvedValue([{ id: 'delivery', fencingToken: 7, eventData: {
      event_id: 'event', event_type: 'GateEntryConfirmed.v1', school_id: 'school', aggregate_type: 'GATE_ENTRY',
      aggregate_id: 'entry', occurred_at: '2026-12-07T12:00:00Z',
    } }]);
    const query = vi.fn().mockResolvedValue({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ school_status: 'ACTIVE', gate_enabled: true, student_status: 'ACTIVE', entry_status: 'ACTIVE',
        school_day: '2026-12-07', school_today: '2026-12-07', student_id: 'student', school_name: 'Demo', timezone: 'America/Lima',
        student_given_names: 'Estudiante', student_family_names: 'Ficticio' }] })
      .mockResolvedValueOnce({ rows: [{ guardian_id: 'guardian', chat_id: 1234, dispatch_status: null }] });
    const sendMessage = vi.fn();
    const runner = new TelegramGateNotificationRunner({ query } as unknown as Pool,
      { botUsername: 'demo_test_bot', botToken: 'synthetic', apiBaseUrl: 'https://api.telegram.org', deliveryEnabledFrom: new Date('2026-12-07T00:00:00Z') },
      { sendMessage, getUpdates: vi.fn() });
    const stats = await runner.processPendingGateDeliveries({ workerId: 'worker', limit: 1, deadlineMs: Date.now() - 1 });
    expect(stats.failedEvents).toBe(1);
    expect(stats.messagesAccepted).toBe(0);
    expect(sendMessage).not.toHaveBeenCalled();
    expect(outbox.acknowledgeDelivery).not.toHaveBeenCalled();
    expect(outbox.failDelivery).toHaveBeenCalledWith(expect.anything(), 'delivery', 'worker', 7, expect.stringContaining('deferred'));
  });
});
