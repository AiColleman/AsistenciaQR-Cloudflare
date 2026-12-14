import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Writable } from 'node:stream';
import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { dumpPostgresSnapshot } from '../../src/server/operations/backup_postgres_dump.js';
import { withBackupSnapshot } from '../../src/server/operations/backup_snapshot.js';

const syntheticPort = process.env.AQR_SYNTHETIC_PG_PORT;
const syntheticDirectory = process.env.AQR_SYNTHETIC_PG_DIRECTORY;
const pgDump = process.env.AQR_SYNTHETIC_PG_DUMP;
const enabled = Boolean(syntheticPort && syntheticDirectory && pgDump);

describe.skipIf(!enabled)('backup snapshot with synthetic PostgreSQL', () => {
  it('exports the same state seen before a concurrent insert', async () => {
    const pool = new pg.Pool({ host: '127.0.0.1', port: Number(syntheticPort), user: 'aqr_test', database: 'postgres' });
    try {
      const current = await pool.query("SELECT current_setting('data_directory') AS directory");
      const normalize = (path: string) => path.replaceAll('\\', '/').toLowerCase();
      if (normalize(current.rows[0].directory) !== normalize(syntheticDirectory!)) throw new Error('Wrong synthetic cluster');
      await pool.query('CREATE TABLE backup_synthetic_probe (id integer PRIMARY KEY)');
      try {
        await pool.query('INSERT INTO backup_synthetic_probe VALUES (1)');
        const result = await withBackupSnapshot(() => pool.connect(), async (snapshot, client) => {
          const initial = await client.query('SELECT count(*)::text AS snapshot_id FROM backup_synthetic_probe');
          await pool.query('INSERT INTO backup_synthetic_probe VALUES (2)');
          const { stdout } = await promisify(execFile)(pgDump!, [
            '--host=127.0.0.1', '--port=' + syntheticPort, '--username=aqr_test', '--dbname=postgres',
            '--data-only', '--inserts', '--table=public.backup_synthetic_probe', '--snapshot=' + snapshot,
          ], { env: { NODE_ENV: 'test', SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP } });
          return { count: initial.rows[0]?.snapshot_id, dump: stdout };
        });
        expect(result.count).toBe('1');
        expect(result.dump).toContain('VALUES (1)');
        expect(result.dump).not.toContain('VALUES (2)');
      } finally {
        await pool.query('DROP TABLE backup_synthetic_probe');
      }
    } finally {
      await pool.end();
    }
  }, 15000);

  it('streams a custom-format dump without exposing connection secrets in arguments', async () => {
    const pool = new pg.Pool({ host: '127.0.0.1', port: Number(syntheticPort), user: 'aqr_test', database: 'postgres' });
    try {
      const current = await pool.query("SELECT current_setting('data_directory') AS directory");
      const normalize = (path: string) => path.replaceAll('\\', '/').toLowerCase();
      if (normalize(current.rows[0].directory) !== normalize(syntheticDirectory!)) throw new Error('Wrong synthetic cluster');
      const chunks: Buffer[] = [];
      const output = new Writable({ write(chunk, _encoding, callback) { chunks.push(Buffer.from(chunk)); callback(); } });
      await withBackupSnapshot(() => pool.connect(), async snapshot => {
        await dumpPostgresSnapshot({
          executable: pgDump!, snapshot, host: '127.0.0.1', port: Number(syntheticPort),
          database: 'postgres', user: 'aqr_test', sslMode: 'disable',
        }, output);
      });
      expect(Buffer.concat(chunks).subarray(0, 5).toString()).toBe('PGDMP');
    } finally {
      await pool.end();
    }
  }, 15000);
});
