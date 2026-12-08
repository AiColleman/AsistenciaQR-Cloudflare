import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/server/reports/report_queue_consumer.js',()=>({processReportQueueBatch:vi.fn().mockResolvedValue(undefined)}));
vi.mock('../../src/server/students/photo_import_worker.js',()=>({processPhotoImportItem:vi.fn().mockResolvedValue('DONE')}));
vi.mock('../../src/server/db/pool.js',()=>({createHyperdrivePool:()=>({end:vi.fn()})}));
import { processDemoQueue } from '../../src/server/students/photo_import_queue.js';
import { processReportQueueBatch } from '../../src/server/reports/report_queue_consumer.js';
import { processPhotoImportItem } from '../../src/server/students/photo_import_worker.js';
describe('mixed demo queue',()=>{
  it('keeps report delivery while processing photo messages separately',async()=>{
    const report={body:{exportId:'report',schoolId:'school'},ack:vi.fn(),retry:vi.fn()};
    const photo={body:{kind:'PHOTO_IMPORT',itemId:'00000000-0000-4000-8000-000000000001'},ack:vi.fn(),retry:vi.fn()};
    await processDemoQueue({messages:[report,photo]} as never,{HYPERDRIVE:{connectionString:'synthetic'},PHOTOS_BUCKET:{} as never,SESSION_SECRET:'synthetic'});
    expect(vi.mocked(processReportQueueBatch).mock.calls[0][0].messages).toEqual([report]);
    expect(processPhotoImportItem).toHaveBeenCalled();expect(photo.ack).toHaveBeenCalledOnce();expect(report.ack).not.toHaveBeenCalled();
  });
});
