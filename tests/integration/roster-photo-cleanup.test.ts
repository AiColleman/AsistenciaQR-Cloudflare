import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { processRosterPhotoCleanup } from '../../src/server/students/roster_photo_cleanup.js';

const databaseUrl = process.env.DATABASE_URL || '';
const parsed = new URL(databaseUrl);
if (!['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) || parsed.pathname !== '/roster_cleanup_test') {
  throw new Error('An isolated loopback roster_cleanup_test database is required.');
}

describe('durable photo cleanup with PostgreSQL', () => {
  it('backs off a failing object so another object can be cleaned', async () => {
    const pool = new Pool({ connectionString: databaseUrl });
    const school = randomUUID();
    const first = `photos/${school}/one`, second = `photos/${school}/two`;
    const remove = vi.fn().mockRejectedValueOnce(new Error('synthetic')).mockResolvedValue(undefined);
    const env = { HYPERDRIVE: { connectionString: databaseUrl }, PHOTOS_BUCKET: { delete: remove } };
    try {
      await pool.query(`INSERT INTO app.schools(id,name) VALUES($1,'Synthetic')`, [school]);
      await pool.query(`INSERT INTO app.student_photo_cleanup_jobs(school_id,object_key,created_at) VALUES($1,$2,clock_timestamp()-interval '1 second'),($1,$3,clock_timestamp())`, [school, first, second]);
      expect(await processRosterPhotoCleanup(env as never)).toEqual({ retry: 1, deleted: 1 });
      expect(await processRosterPhotoCleanup(env as never)).toEqual({});
      expect(remove.mock.calls.map(call => call[0])).toEqual([first, second]);
      const rows = (await pool.query('SELECT object_key,state,available_at>clock_timestamp() AS delayed FROM app.student_photo_cleanup_jobs WHERE school_id=$1 ORDER BY object_key', [school])).rows;
      expect(rows).toEqual([{ object_key: first, state: 'PENDING', delayed: true }, { object_key: second, state: 'DONE', delayed: false }]);
    } finally {
      await pool.query('DELETE FROM app.student_photo_cleanup_jobs WHERE school_id=$1', [school]);
      await pool.query('DELETE FROM app.schools WHERE id=$1', [school]);
      await pool.end();
    }
  });
  it('allows two consumers to claim different objects without duplicating a claim', async () => {
    const pool = new Pool({ connectionString: databaseUrl });
    const school = randomUUID(), first = `photos/${school}/one`, second = `photos/${school}/two`;
    const remove = vi.fn().mockResolvedValue(undefined);
    const env = { HYPERDRIVE: { connectionString: databaseUrl }, PHOTOS_BUCKET: { delete: remove } };
    try {
      await pool.query(`INSERT INTO app.schools(id,name) VALUES($1,'Synthetic')`, [school]);
      await pool.query(`INSERT INTO app.student_photo_cleanup_jobs(school_id,object_key) VALUES($1,$2),($1,$3)`, [school, first, second]);
      const outcomes = await Promise.all([processRosterPhotoCleanup(env as never), processRosterPhotoCleanup(env as never)]);
      expect(outcomes.reduce((sum, result) => sum + Number(result.deleted ?? 0), 0)).toBe(2);
      expect(remove.mock.calls.map(call => call[0]).sort()).toEqual([first, second].sort());
      expect((await pool.query(`SELECT count(*)::int AS n FROM app.student_photo_cleanup_jobs WHERE school_id=$1 AND state='DONE'`, [school])).rows[0].n).toBe(2);
    } finally {
      await pool.query('DELETE FROM app.student_photo_cleanup_jobs WHERE school_id=$1', [school]);
      await pool.query('DELETE FROM app.schools WHERE id=$1', [school]);
      await pool.end();
    }
  });
});
