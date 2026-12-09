import fs from 'node:fs';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = new URL(process.env.DATABASE_URL || 'postgres://localhost/invalid');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.pathname !== '/roster_audit_test') {
  throw new Error('An isolated loopback roster_audit_test database is required.');
}
const pool = new Pool({ connectionString: url.toString(), max: 1 });
const entityTypes = {
  enrollments: 'ENROLLMENT', students: 'STUDENT', student_photos: 'STUDENT_PHOTO',
  guardian_student_links: 'GUARDIAN_STUDENT_LINK', family_activation_codes: 'FAMILY_ACTIVATION_CODE',
  student_qr_credentials: 'STUDENT_QR_CREDENTIAL', gate_days: 'GATE_DAY', gate_entries: 'GATE_ENTRY',
  class_sessions: 'CLASS_SESSION', class_results: 'CLASS_RESULT', session_transfers: 'SESSION_TRANSFER', corrections: 'CORRECTION',
} as const;

describe('roster import audit cleanup', () => {
  beforeAll(async () => {
    await pool.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='asistencia_app') THEN CREATE ROLE asistencia_app NOLOGIN; END IF; END $$;
      CREATE SCHEMA app;
      CREATE TABLE app.audit_events(id integer PRIMARY KEY,school_id uuid,action text,object_type text,object_id text,details jsonb);
      CREATE TABLE app.photo_import_jobs(id uuid PRIMARY KEY,school_id uuid);
      CREATE TABLE app.import_jobs(id uuid PRIMARY KEY,school_id uuid,kind text);
      GRANT USAGE ON SCHEMA app TO asistencia_app;
      GRANT SELECT,INSERT ON app.audit_events TO asistencia_app;
      GRANT SELECT,DELETE ON app.photo_import_jobs,app.import_jobs TO asistencia_app;`);
    await pool.query(fs.readFileSync('db/migrations/062_roster_import_audit_cleanup.sql', 'utf8'));
    for (const table of Object.keys(entityTypes)) {
      await pool.query(`CREATE TABLE app.${table}(id uuid PRIMARY KEY,school_id uuid); GRANT SELECT,DELETE ON app.${table} TO asistencia_app`);
    }
    await pool.query(fs.readFileSync('db/migrations/063_roster_entity_audit_cleanup.sql', 'utf8'));
  });
  afterAll(async () => { await pool.end(); });

  it('erases only audit belonging to removed roster jobs, preserving other schools and general audit', async () => {
    const school = '11111111-1111-4111-8111-111111111111';
    const otherSchool = '22222222-2222-4222-8222-222222222222';
    const photo = '33333333-3333-4333-8333-333333333333';
    const roster = '44444444-4444-4444-8444-444444444444';
    const otherJob = '55555555-5555-4555-8555-555555555555';
    const guardian = '66666666-6666-4666-8666-666666666666';
    await pool.query('INSERT INTO app.photo_import_jobs VALUES ($1,$2),($3,$4)', [photo, school, otherJob, otherSchool]);
    await pool.query("INSERT INTO app.import_jobs VALUES ($1,$2,'ROSTER'),($3,$2,'GUARDIANS')", [roster, school, guardian]);
    await pool.query(`INSERT INTO app.audit_events VALUES
        (1,$2,'STUDENT_PHOTO_UPLOADED','STUDENT_PHOTO','photo','{"jobId":"${photo}"}'),
        (2,$2,'PHOTO_IMPORT_CONFIRMED','PHOTO_IMPORT',$1,'{}'),
        (3,$2,'IMPORT_PREVIEWED','IMPORT_JOB',$5,'{}'),
        (4,$2,'IMPORT_COMMITTED','IMPORT_JOB',$5,'{}'),
        (5,$4,'PHOTO_IMPORT_CONFIRMED','PHOTO_IMPORT',$3,'{}'),
        (6,$2,'AUTH_LOGIN','ACCOUNT',$5,'{}'),
        (7,$2,'IMPORT_PREVIEWED','IMPORT_JOB',$6,'{}')`, [photo, school, otherJob, otherSchool, roster, guardian]);
    await pool.query('SET ROLE asistencia_app');
    try {
      await pool.query('BEGIN');
      await pool.query('DELETE FROM app.photo_import_jobs WHERE id=$1', [photo]);
      await pool.query('ROLLBACK');
      expect((await pool.query('SELECT count(*)::int AS n FROM app.audit_events')).rows[0].n).toBe(7);
      await pool.query('DELETE FROM app.photo_import_jobs WHERE id=$1', [photo]);
      await pool.query('DELETE FROM app.import_jobs WHERE id=$1', [roster]);
      await pool.query('DELETE FROM app.import_jobs WHERE id=$1', [guardian]);
      expect((await pool.query('SELECT id FROM app.audit_events ORDER BY id')).rows.map(r => r.id)).toEqual([5, 6, 7]);
      expect((await pool.query("SELECT has_function_privilege(current_user, 'app.erase_roster_import_audit()', 'EXECUTE') AS permitted")).rows[0].permitted).toBe(false);
      await expect(pool.query('DELETE FROM app.audit_events WHERE id=6')).rejects.toMatchObject({ code: '42501' });
    } finally { await pool.query('RESET ROLE'); }
  });

  it('erases entity audit only during the roster transaction and keeps other schools and unrelated types', async () => {
    const client = await pool.connect();
    const school = '11111111-1111-4111-8111-111111111111', other = '22222222-2222-4222-8222-222222222222';
    try {
      let i = 100;
      for (const [table, type] of Object.entries(entityTypes)) {
        const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
        await client.query(`INSERT INTO app.${table} VALUES ($1,$2)`, [id, school]);
        await client.query(`INSERT INTO app.audit_events VALUES ($1,$2,'TEST',$3,$4,'{}'),($5,$6,'TEST',$3,$4,'{}')`, [i, school, type, id, i + 1000, other]);
        i++;
      }
      await client.query('SET ROLE asistencia_app');
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.roster_erasure','on',true)");
      for (const table of Object.keys(entityTypes)) await client.query(`DELETE FROM app.${table} WHERE school_id=$1`, [school]);
      expect((await client.query('SELECT count(*)::int AS n FROM app.audit_events WHERE id BETWEEN 100 AND 111')).rows[0].n).toBe(0);
      expect((await client.query('SELECT count(*)::int AS n FROM app.audit_events WHERE id BETWEEN 1100 AND 1111')).rows[0].n).toBe(12);
      await client.query('ROLLBACK');
      expect((await client.query('SELECT count(*)::int AS n FROM app.audit_events WHERE id BETWEEN 100 AND 111')).rows[0].n).toBe(12);
      await client.query('DELETE FROM app.enrollments WHERE school_id=$1', [school]);
      expect((await client.query('SELECT count(*)::int AS n FROM app.audit_events WHERE id=100')).rows[0].n).toBe(1);
      expect((await client.query("SELECT has_function_privilege(current_user, 'app.erase_roster_entity_audit()', 'EXECUTE') AS permitted")).rows[0].permitted).toBe(false);
    } finally { await client.query('RESET ROLE'); client.release(); }
  });
});
