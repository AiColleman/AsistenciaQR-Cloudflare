import { describe, expect, it, vi } from 'vitest';
import { settleMultipartBeforeDeletion, uploadMultipartArchive } from '../../src/server/students/multipart_archive.js';

describe('settling an interrupted multipart archive', () => {
  it('aborts and waits for the terminal no-such-upload result before deleting the object', async () => {
    const order: string[] = [];
    const upload = { abort: vi.fn(async () => { order.push('abort'); }), uploadPart: vi.fn(async () => { order.push('probe'); throw new Error('No such upload (10024)'); }) };
    const bucket = { resumeMultipartUpload: vi.fn(() => upload), delete: vi.fn(async () => { order.push('delete'); }) };
    await settleMultipartBeforeDeletion(bucket as never, 'photos/opaque.zip', 'upload-id');
    expect(order).toEqual(['abort', 'probe', 'delete']);
  });
  it('leaves the object untouched when abort or terminal confirmation is uncertain', async () => {
    for (const scenario of ['abort', 'probe-error', 'probe-success']) {
      const upload = { abort: vi.fn(async () => { if (scenario === 'abort') throw new Error('offline'); }), uploadPart: vi.fn(async () => { if (scenario === 'probe-error') throw new Error('offline'); return { partNumber: 10000, etag: 'test' }; }) };
      const bucket = { resumeMultipartUpload: vi.fn(() => upload), delete: vi.fn() };
      await expect(settleMultipartBeforeDeletion(bucket as never, 'photos/opaque.zip', 'upload-id')).rejects.toThrow();
      expect(bucket.delete).not.toHaveBeenCalled();
    }
  });
  it('deletes the object when abort reports the upload has already ended', async () => {
    const upload = { abort: vi.fn().mockRejectedValue(new Error('No such upload (10024)')), uploadPart: vi.fn() };
    const bucket = { resumeMultipartUpload: vi.fn(() => upload), delete: vi.fn() };
    await settleMultipartBeforeDeletion(bucket as never, 'photos/opaque.zip', 'upload-id');
    expect(bucket.delete).toHaveBeenCalledWith('photos/opaque.zip');
    expect(upload.uploadPart).not.toHaveBeenCalled();
  });
});

describe('uploading a multipart archive', () => {
  it('stores the upload ID before uploading any bytes and publishes after completion', async () => {
    const order: string[] = [];
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('INSERT INTO')) order.push('reserve');
      else if (sql.includes('WITH accepted')) order.push('publish');
      else if (sql.includes("SET upload_id=")) order.push('store-id');
      else if (sql.includes("SET state='COMPLETING'")) order.push('admit');
      return { rowCount: 1, rows: [{ id: 'attempt' }] };
    });
    const pool = { query, connect: vi.fn(async () => ({ query, release: vi.fn() })) };
    const upload = { uploadId: 'id', uploadPart: vi.fn(async () => { order.push('part'); return { partNumber: 1, etag: 'etag' }; }), complete: vi.fn(async () => { order.push('complete'); }), abort: vi.fn() };
    const bucket = { createMultipartUpload: vi.fn(async () => { order.push('create'); return upload; }) };
    await uploadMultipartArchive(pool as never, bucket as never, 'school', 'actor', 'job', new Uint8Array([1]));
    expect(order).toEqual(['reserve', 'create', 'store-id', 'part', 'admit', 'complete', 'publish']);
  });
  it('does not send bytes when the durable upload-ID registration loses the race', async () => {
    const pool = { query: vi.fn(async (sql: string) => ({ rowCount: sql.includes('SET upload_id=') ? 0 : 1, rows: [] })) };
    const upload = { uploadId: 'id', uploadPart: vi.fn(), complete: vi.fn(), abort: vi.fn() };
    const bucket = { createMultipartUpload: vi.fn().mockResolvedValue(upload) };
    await expect(uploadMultipartArchive(pool as never, bucket as never, 'school', 'actor', 'job', new Uint8Array([1]))).rejects.toThrow();
    expect(upload.abort).toHaveBeenCalledOnce();
    expect(upload.uploadPart).not.toHaveBeenCalled();
    expect(upload.complete).not.toHaveBeenCalled();
  });
});
