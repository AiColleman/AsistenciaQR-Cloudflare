import vinextHandler from 'vinext/server/fetch-handler';
import { processReportQueueBatch, type ReportQueueMessage } from './server/reports/report_queue_consumer.js';
import { processScheduledIdentityMail } from './server/auth/identity_mail_scheduled.js';
import type { CloudflareRuntimeEnv } from './server/db/cloudflare_env.js';

export default {
  fetch: vinextHandler.fetch,
  async scheduled(_controller: unknown, env: CloudflareRuntimeEnv): Promise<void> {
    try {
      const outcomes = await processScheduledIdentityMail(env);
      if (!outcomes.disabled) console.log(JSON.stringify({ worker: 'identity-mail', outcomes }));
    } catch {
      throw new Error('IDENTITY_MAIL_DISPATCH_UNAVAILABLE');
    }
  },
  async queue(batch: MessageBatch<ReportQueueMessage>, env: unknown): Promise<void> {
    await processReportQueueBatch(batch, env);
  },
};
