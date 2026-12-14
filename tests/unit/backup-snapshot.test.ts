import { describe, expect, it } from 'vitest';
import { withBackupSnapshot } from '../../src/server/operations/backup_snapshot.js';

describe('backup snapshot coordination', () => {
  it('holds the same snapshot until inventory and dump finish', async () => {
    const calls: string[] = [];
    const client = {
      query: async (sql: string) => {
        calls.push(sql);
        return { rows: sql.includes('pg_export_snapshot') ? [{ snapshot_id: '00000003-0000001B-1' }] : [] };
      },
      release: (destroy?: boolean) => calls.push('release:' + Boolean(destroy)),
    };
    const result = await withBackupSnapshot(async () => client, async (snapshot, session) => {
      expect(snapshot).toBe('00000003-0000001B-1');
      expect(session).toBe(client);
      calls.push('inventory-and-dump');
      return 42;
    });
    expect(result).toBe(42);
    expect(calls).toEqual([
      'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY',
      'SELECT pg_export_snapshot() AS snapshot_id',
      'inventory-and-dump', 'COMMIT', 'release:false',
    ]);
  });

  it('rolls back on capture failure and destroys a client if rollback fails', async () => {
    const calls: string[] = [];
    const client = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql === 'ROLLBACK') throw new Error('connection lost');
        return { rows: sql.includes('pg_export_snapshot') ? [{ snapshot_id: '00000003-0000001B-1' }] : [] };
      },
      release: (destroy?: boolean) => calls.push('release:' + Boolean(destroy)),
    };
    await expect(withBackupSnapshot(async () => client, async () => { throw new Error('capture failed'); }))
      .rejects.toThrow('capture failed');
    expect(calls.slice(-2)).toEqual(['ROLLBACK', 'release:true']);
  });

  it('rejects invalid snapshot identifiers before capture', async () => {
    let called = false;
    const client = {
      query: async (sql: string) => ({ rows: sql.includes('pg_export_snapshot') ? [{ snapshot_id: '--bad' }] : [] }),
      release: () => {},
    };
    await expect(withBackupSnapshot(async () => client, async () => { called = true; })).rejects.toThrow();
    expect(called).toBe(false);
  });
});
