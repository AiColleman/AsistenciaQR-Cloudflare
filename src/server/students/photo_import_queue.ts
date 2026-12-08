import { z } from 'zod';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';
import { processReportQueueBatch, type ReportQueueMessage } from '../reports/report_queue_consumer.js';
import { processPhotoImportItem } from './photo_import_worker.js';
import type { PhotoImportMessage } from './photo_import_service.js';

export async function processDemoQueue(batch: MessageBatch<ReportQueueMessage | PhotoImportMessage>, env: CloudflareRuntimeEnv) {
  const photos = batch.messages.filter(m => 'kind' in m.body && m.body.kind === 'PHOTO_IMPORT');
  const reports = batch.messages.filter(m => !('kind' in m.body && m.body.kind === 'PHOTO_IMPORT')) as MessageBatch<ReportQueueMessage>['messages'];
  if (reports.length) await processReportQueueBatch({ ...batch, messages: reports },env);
  if (!photos.length) return;
  if (!env.HYPERDRIVE?.connectionString || !env.PHOTOS_BUCKET || typeof env.SESSION_SECRET !== 'string') throw new Error('PHOTO_IMPORT_UNAVAILABLE');
  const pool = createHyperdrivePool(env.HYPERDRIVE.connectionString);
  try {
    for (const message of photos) {
      const parsed = z.object({ kind:z.literal('PHOTO_IMPORT'),itemId:z.string().uuid() }).strict().safeParse(message.body);
      if (!parsed.success) { message.ack(); continue; }
      try { await processPhotoImportItem(pool,env.PHOTOS_BUCKET,parsed.data.itemId,env.SESSION_SECRET); message.ack(); }
      catch { message.retry({delaySeconds:30}); }
    }
  } finally { await pool.end(); }
}
