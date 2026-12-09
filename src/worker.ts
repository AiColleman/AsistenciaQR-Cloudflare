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

export default {
  fetch: withImmediateInvitationMail(withTelegramGateDelivery(vinextHandler.fetch, waitUntil), waitUntil),
  async scheduled(_controller: unknown, env: CloudflareRuntimeEnv): Promise<void> {
    const results = await Promise.allSettled([ (async () => {
      const outcomes = await processScheduledGateOpening(env);
      console.log(JSON.stringify({ worker: 'gate-opening', outcomes }));
    })(), (async () => {
      const outcomes = await processScheduledIdentityMail(env);
      if (!outcomes.disabled) console.log(JSON.stringify({ worker: 'identity-mail', outcomes }));
    })(), (async () => {
      const outcomes = await processCloudflareTelegram(env);
      if (!outcomes.disabled) console.log(JSON.stringify({ worker: 'telegram', outcomes }));
    })(), (async () => {
      const outcomes = await processRosterPhotoCleanup(env);
      if (!outcomes.disabled) console.log(JSON.stringify({ worker: 'roster-photo-cleanup', outcomes }));
    })(), (async () => {
      await maintainPhotoImports(env);
    })() ]);
    if (results.some(result => result.status === 'rejected')) throw new Error('SCHEDULED_DISPATCH_UNAVAILABLE');
  },
  async queue(batch: MessageBatch<ReportQueueMessage | PhotoImportMessage>, env: CloudflareRuntimeEnv): Promise<void> {
    await processDemoQueue(batch, env);
  },
};
