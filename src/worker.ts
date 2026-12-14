import { processScheduledGateOpening } from './server/gate/gate_cloudflare.js';
import vinextHandler from 'vinext/server/fetch-handler';
import type { ReportQueueMessage } from './server/reports/report_queue_consumer.js';
import { processDemoQueue } from './server/students/photo_import_queue.js';
import { maintainPhotoImports } from './server/students/photo_import_worker.js';
import type { PhotoImportMessage } from './server/students/photo_import_service.js';
import { processScheduledIdentityMail } from './server/auth/identity_mail_scheduled.js';
import { withImmediateInvitationMail } from './server/auth/identity_mail_immediate.js';
import { processRosterPhotoCleanup } from './server/students/roster_photo_cleanup.js';
import type { CloudflareRuntimeEnv } from './server/db/cloudflare_env.js';
import { waitUntil } from 'cloudflare:workers';
import { processCloudflareTelegram, withTelegramGateDelivery } from './server/operations/telegram_cloudflare.js';
import {
  recordScheduledTelemetry,
  type ScheduledTaskName,
  withWorkerHttpTelemetry,
} from './server/operations/worker_telemetry.js';

async function runScheduledUnit(
  env: CloudflareRuntimeEnv,
  name: ScheduledTaskName,
  work: () => Promise<unknown>
): Promise<void> {
  const startedAt = Date.now();
  try {
    const outcomes = await work();
    const disabled = Boolean(
      outcomes &&
        typeof outcomes === 'object' &&
        'disabled' in outcomes &&
        (outcomes as { disabled?: unknown }).disabled
    );
    recordScheduledTelemetry(env, name, disabled ? 'disabled' : 'ok', Date.now() - startedAt);
    if (outcomes && !disabled) {
      console.log(JSON.stringify({ worker: name, outcomes }));
    }
  } catch (error) {
    recordScheduledTelemetry(env, name, 'error', Date.now() - startedAt);
    throw error;
  }
}

export default {
  fetch: withWorkerHttpTelemetry(
    withImmediateInvitationMail(withTelegramGateDelivery(vinextHandler.fetch, waitUntil), waitUntil)
  ),
  async scheduled(_controller: unknown, env: CloudflareRuntimeEnv): Promise<void> {
    const results = await Promise.allSettled([
      runScheduledUnit(env, 'gate-opening', () => processScheduledGateOpening(env)),
      runScheduledUnit(env, 'identity-mail', () => processScheduledIdentityMail(env)),
      runScheduledUnit(env, 'telegram', () => processCloudflareTelegram(env)),
      runScheduledUnit(env, 'roster-photo-cleanup', () => processRosterPhotoCleanup(env)),
      runScheduledUnit(env, 'photo-imports', () => maintainPhotoImports(env)),
    ]);
    if (results.some(result => result.status === 'rejected')) throw new Error('SCHEDULED_DISPATCH_UNAVAILABLE');
  },
  async queue(batch: MessageBatch<ReportQueueMessage | PhotoImportMessage>, env: CloudflareRuntimeEnv): Promise<void> {
    await processDemoQueue(batch, env);
  },
};
