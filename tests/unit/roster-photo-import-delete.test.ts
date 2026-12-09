import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnnualRosterDeletionService } from '../../src/server/students/roster_deletion_service.js';
import { StudentTransactions } from '../../src/server/students/student_transactions.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';

afterEach(() => vi.restoreAllMocks());

describe('annual roster photo-import cleanup', () => {
  function fixture(blocked = false) {
    const queries: Array<{ sql: string; values: unknown[] }> = [];
    const client = { query: async (sql: string, values: unknown[] = []) => {
      queries.push({ sql, values });
      if (sql.includes('SELECT EXISTS') && sql.includes('app.photo_import_jobs')) return { rows: [{ found: blocked }] };
      return { rows: [{ found: false }], rowCount: 1 };
    } };
    vi.spyOn(StudentTransactions.prototype, 'run').mockImplementation(async (_actor, _school, work) => work(client as never));
    const service = new AnnualRosterDeletionService({} as never, new ControlledTestClock('2026-12-08T12:00:00Z'), {} as never, 'local-test-secret');
    const internals = service as unknown as { snapshot: (...args: unknown[]) => Promise<unknown>; validateToken: (...args: unknown[]) => void };
    vi.spyOn(internals, 'snapshot').mockResolvedValue({ name: '2026', fingerprint: 'fingerprint', counts: {} });
    vi.spyOn(internals, 'validateToken').mockImplementation(() => undefined);
    return { service, queries };
  }
  const input = { yearName: '2026', reason: 'Retirar padrón sintético', previewToken: 'token' };
  it('marks only the selected school/year multipart attempts before deleting their import jobs', async () => {
    const f = fixture();
    await f.service.remove('actor', 'school', 'year', input, undefined, {} as never);
    const queue = f.queries.find(x => x.sql.includes('UPDATE app.photo_archive_attempts') && x.sql.includes('photo_import_jobs'));
    const remove = f.queries.find(x => x.sql.includes('DELETE FROM app.photo_import_jobs'));
    const erasure = f.queries.find(x => x.sql.includes("set_config('app.roster_erasure'"));
    expect(queue?.values).toEqual(['school', 'year']);
    expect(remove?.values).toEqual(['school', 'year']);
    expect(f.queries.indexOf(queue!)).toBeLessThan(f.queries.indexOf(remove!));
    expect(erasure).toBeDefined();
    expect(f.queries.indexOf(erasure!)).toBeLessThan(f.queries.indexOf(remove!));
    expect(f.queries.some(x => x.sql.includes('ANNUAL_ROSTER_DELETED'))).toBe(false);
  });
  it('refuses to delete when an upload or photo worker is still active', async () => {
    const f = fixture(true);
    await expect(f.service.remove('actor', 'school', 'year', input, undefined, {} as never)).rejects.toThrow();
    expect(f.queries.some(x => x.sql.includes('DELETE FROM app.photo_import_jobs'))).toBe(false);
  });
});
