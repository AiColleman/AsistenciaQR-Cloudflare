import vinextHandler from 'vinext/server/fetch-handler';
import { processReportQueueBatch, type ReportQueueMessage } from './server/reports/report_queue_consumer.js';

export default {
  fetch: vinextHandler.fetch,
  async queue(batch: MessageBatch<ReportQueueMessage>, env: unknown): Promise<void> {
    await processReportQueueBatch(batch, env);
  },
};
