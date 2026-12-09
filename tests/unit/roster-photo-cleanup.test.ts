import { describe, expect, it, vi } from 'vitest';
import { processRosterPhotoCleanup } from '../../src/server/students/roster_photo_cleanup.js';

describe('roster photo cleanup', () => {
  function fixture() {
    const query = vi.fn().mockResolvedValueOnce({ rows: [{ id: 'job', object_key: 'photos/synthetic/photo.png', fence: '1' }] }).mockResolvedValue({ rowCount: 1, rows: [] });
    const pool = { query, end: vi.fn().mockResolvedValue(undefined) };
    const remove = vi.fn().mockResolvedValue(undefined);
    return { query, pool, remove, deps: { poolFactory: vi.fn().mockReturnValue(pool) }, env: { HYPERDRIVE: { connectionString: 'synthetic' }, PHOTOS_BUCKET: { delete: remove } } };
  }
  it('deletes one claimed object and acknowledges its lease', async () => {
    const f = fixture();
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ deleted: 1 });
    expect(f.remove).toHaveBeenCalledWith('photos/synthetic/photo.png');
    expect(f.query.mock.calls[1][0]).toContain("state='DONE'");
    expect(f.pool.end).toHaveBeenCalledOnce();
  });
  it('drains multiple available objects in one invocation', async () => {
    const f = fixture();
    f.query.mockReset()
      .mockResolvedValueOnce({ rows: [{ id: 'one', object_key: 'photos/one', fence: '1' }] })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rows: [{ id: 'two', object_key: 'photos/two', fence: '1' }] })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rows: [] });
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ deleted: 2 });
    expect(f.remove.mock.calls.map(call => call[0])).toEqual(['photos/one', 'photos/two']);
  });
  it('deletes a claimed group in one R2 request and acknowledges the fenced group', async () => {
    const f = fixture();
    f.query.mockReset()
      .mockResolvedValueOnce({ rows: [{ id: 'one', object_key: 'photos/one', fence: '1' }, { id: 'two', object_key: 'photos/two', fence: '2' }] })
      .mockResolvedValueOnce({ rowCount: 2 })
      .mockResolvedValueOnce({ rows: [] });
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ deleted: 2 });
    expect(f.remove).toHaveBeenCalledOnce();
    expect(f.remove).toHaveBeenCalledWith(['photos/one', 'photos/two']);
    expect(f.query.mock.calls[1][0]).toContain('fence');
    expect(f.query.mock.calls[0][0]).toContain('available_at<=clock_timestamp()');
  });
  it('requeues the whole group after an uncertain partial R2 failure', async () => {
    const f = fixture();
    f.query.mockReset().mockResolvedValueOnce({ rows: [{ id: 'one', object_key: 'photos/one', fence: '1' }, { id: 'two', object_key: 'photos/two', fence: '2' }] }).mockResolvedValueOnce({ rowCount: 2 }).mockResolvedValue({ rows: [] });
    f.remove.mockRejectedValue(new Error('R2 failed'));
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ retry: 2 });
    expect(f.query.mock.calls[1][0]).toContain("state='PENDING'");
    expect(f.query.mock.calls[1][0]).toContain('j.fence=c.fence');
  });
  it('continues with older retries after a successful group', async () => {
    const f = fixture();
    f.query.mockReset()
      .mockResolvedValueOnce({ rows: [{ id: 'one', object_key: 'photos/one', fence: '1' }, { id: 'two', object_key: 'photos/two', fence: '2' }] })
      .mockResolvedValueOnce({ rowCount: 2 })
      .mockResolvedValueOnce({ rows: [{ id: 'retry', object_key: 'photos/retry', fence: '3' }] })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rows: [] });
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ deleted: 3 });
    expect(f.remove.mock.calls.map(call => call[0])).toEqual([['photos/one', 'photos/two'], 'photos/retry']);
  });
  it('does not claim success or sweep when a group lease is lost', async () => {
    const f = fixture();
    f.query.mockReset().mockResolvedValueOnce({ rows: [{ id: 'one', object_key: 'photos/one', fence: '1' }, { id: 'two', object_key: 'photos/two', fence: '2' }] }).mockResolvedValueOnce({ rowCount: 1 });
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ deleted: 1, leaseLost: 1 });
    expect(f.query.mock.calls.some(call => /DELETE FROM app\.student_photo_cleanup_jobs/.test(call[0]))).toBe(false);
  });
  it('removes completed cleanup records after deletion without removing pending records', async () => {
    const f = fixture();
    await processRosterPhotoCleanup(f.env as never, f.deps as never);
    expect(f.query.mock.calls.some(call => /DELETE FROM app\.student_photo_cleanup_jobs/.test(call[0]) && /state='DONE'/.test(call[0]))).toBe(true);
  });
  it('keeps the job pending when object deletion fails', async () => {
    const f = fixture();
    f.remove.mockRejectedValue(new Error('private object key'));
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ retry: 1 });
    expect(f.query.mock.calls[1][0]).toContain("state='PENDING'");
    expect(f.pool.end).toHaveBeenCalledOnce();
  });
  it('does not claim a job when the bucket binding is missing', async () => {
    const f = fixture();
    expect(await processRosterPhotoCleanup({ HYPERDRIVE: f.env.HYPERDRIVE }, f.deps as never)).toEqual({ disabled: true });
    expect(f.deps.poolFactory).not.toHaveBeenCalled();
  });
  it('does not report success when ownership of a completed deletion expired', async () => {
    const f = fixture();
    f.query.mockReset().mockResolvedValueOnce({ rows: [{ id: 'job', object_key: 'photos/synthetic/photo.png', fence: '1' }] }).mockResolvedValueOnce({ rowCount: 0 });
    expect(await processRosterPhotoCleanup(f.env as never, f.deps as never)).toEqual({ leaseLost: 1 });
  });
});
