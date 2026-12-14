import { EventEmitter } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  spawn: () => {
    const child = new EventEmitter() as EventEmitter & { stdout: PassThrough; kill: () => void };
    child.stdout = new PassThrough();
    child.kill = () => {};
    setImmediate(() => {
      child.stdout.write('partial');
      child.emit('close', 1);
    });
    return child;
  },
}));

import { dumpPostgresSnapshot } from '../../src/server/operations/backup_postgres_dump.js';

describe('PostgreSQL dump failure', () => {
  it('refuses unencrypted remote database connections', async () => {
    const sink = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
    await expect(dumpPostgresSnapshot({
      executable: 'synthetic', snapshot: '00000003-0000001B-1', host: 'database.example', port: 5432,
      database: 'synthetic', user: 'synthetic', sslMode: 'disable',
    }, sink)).rejects.toThrow('Invalid PostgreSQL backup configuration');
  });

  it('cancels a stalled output stream when the process fails', async () => {
    const sink = new Writable({ write(_chunk, _encoding, _callback) {} });
    const failure = dumpPostgresSnapshot({
      executable: 'synthetic', snapshot: '00000003-0000001B-1', host: '127.0.0.1', port: 1,
      database: 'synthetic', user: 'synthetic', sslMode: 'disable',
    }, sink);
    const timeout = new Promise<'timeout'>(resolve => setTimeout(() => resolve('timeout'), 500));
    const result = await Promise.race([failure.then(() => 'success', () => 'rejected'), timeout]);
    expect(result).toBe('rejected');
  });
});
