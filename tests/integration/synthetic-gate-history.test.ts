import { Client } from 'pg';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { buildHistoryMonth, HISTORY_FIXTURE, rosterFingerprintSql } from '../../tools/synthetic_gate_history.js';

const url = new URL(process.env.SYNTHETIC_HISTORY_TEST_URL || 'postgres://asistencia_migrator:migrator_pass_local_dev@127.0.0.1:5432/asistencia_escolar_v3');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw new Error('Loopback database required');
const db = new Client({ connectionString: url.toString() });
const local = (sql: string) => sql.replaceAll('app.', 'pg_temp.');
const f = HISTORY_FIXTURE;
const primary = '00000000-0000-4000-8000-000000000001';
const secondary = '00000000-0000-4000-8000-000000000002';
async function fingerprint() { return (await db.query(local(rosterFingerprintSql))).rows[0].roster_fingerprint as string; }
async function execute(from: string, to: string, hash: string) {
  const plan = buildHistoryMonth(from, to, hash);
  await db.query('BEGIN');
  try {
    for (const sql of plan.statements) await db.query(local(sql));
    await db.query('COMMIT');
  } catch (error) { await db.query('ROLLBACK'); throw error; }
}
async function counts() {
  return (await db.query(`SELECT (SELECT count(*)::int FROM pg_temp.gate_days) days,
    (SELECT count(*)::int FROM pg_temp.gate_expected) expected,
    (SELECT count(*)::int FROM pg_temp.gate_entries) entries`)).rows[0];
}
beforeAll(async () => {
  await db.connect();
  await db.query(`CREATE TEMP TABLE schools(id uuid PRIMARY KEY,name text,timezone text);
    CREATE TEMP TABLE academic_years(id uuid PRIMARY KEY,school_id uuid,start_date date,end_date date,status text);
    CREATE TEMP TABLE accounts(id uuid PRIMARY KEY,active boolean);
    CREATE TEMP TABLE account_roles(account_id uuid,school_id uuid,role text,valid_from date,valid_to date);
    CREATE TEMP TABLE students(id uuid PRIMARY KEY,school_id uuid,document_number text,code text,given_names text,family_names text,status text);
    CREATE TEMP TABLE enrollments(id uuid PRIMARY KEY,school_id uuid,academic_year_id uuid,student_id uuid,section_id uuid,status text,valid_from date,valid_to date);
    CREATE TEMP TABLE sections(id uuid PRIMARY KEY,school_id uuid,academic_year_id uuid,shift_id uuid,name text);
    CREATE TEMP TABLE shifts(id uuid PRIMARY KEY,school_id uuid,level_id uuid);
    CREATE TEMP TABLE gate_points(id uuid PRIMARY KEY,school_id uuid,active boolean);
    CREATE TEMP TABLE schedules(id uuid PRIMARY KEY,school_id uuid,context text,scope_type text,scope_id uuid,status text,effective_from date,effective_to date,open_time time,late_from time,close_time time,version int);
    CREATE TEMP TABLE calendar_days(school_id uuid,academic_year_id uuid,date date,is_school_day boolean);
    CREATE TEMP TABLE calendar_overrides(id uuid,school_id uuid,academic_year_id uuid,status text,start_date date,end_date date,scope_type text,scope_id uuid,is_school_day boolean,precedence int,created_at timestamptz);
    CREATE TEMP TABLE exemptions(school_id uuid,student_id uuid,context text,start_date date,end_date date,status text,reason text);
    CREATE TEMP TABLE gate_days(id uuid PRIMARY KEY,school_id uuid,school_day date,shift_id uuid,schedule_version_id uuid,state text,quality_status text,opened_at timestamptz,opened_by uuid,closed_at timestamptz,closed_by uuid,version int,UNIQUE(school_id,school_day,shift_id));
    CREATE TEMP TABLE gate_expected(id uuid PRIMARY KEY,gate_day_id uuid,school_id uuid,student_id uuid,section_id uuid,enrollment_snapshot jsonb,exempt boolean,exemption_reason text,UNIQUE(gate_day_id,student_id));
    CREATE TEMP TABLE gate_entries(id uuid PRIMARY KEY,school_id uuid,gate_day_id uuid,gate_point_id uuid,student_id uuid,credential_id uuid,observed_at timestamptz,recorded_at timestamptz,effective_arrival_at timestamptz,time_source text,punctuality text,justification text,method text,actor_id uuid,status text,UNIQUE(gate_day_id,student_id));`);
  await db.query(`INSERT INTO pg_temp.schools VALUES ($1,'I.E. Demo Cloudflare · Datos Ficticios','America/Lima')`, [f.schoolId]);
  await db.query(`INSERT INTO pg_temp.academic_years VALUES ($1,$2,'2026-03-09','2026-12-11','OPEN')`, [f.yearId, f.schoolId]);
  await db.query(`INSERT INTO pg_temp.accounts VALUES ('${f.actorId}',true);
    INSERT INTO pg_temp.account_roles VALUES ('${f.actorId}','${f.schoolId}','ADMIN','2026-01-01','2026-12-31');
    INSERT INTO pg_temp.gate_points VALUES ('${f.gatePointId}','${f.schoolId}',true);
    INSERT INTO pg_temp.shifts VALUES ('${primary}','${f.schoolId}','${primary}'),('${secondary}','${f.schoolId}','${secondary}');
    INSERT INTO pg_temp.sections VALUES ('${primary}','${f.schoolId}','${f.yearId}','${primary}','A'),('${secondary}','${f.schoolId}','${f.yearId}','${secondary}','B');
    INSERT INTO pg_temp.students SELECT md5('student-'||n)::uuid,'${f.schoolId}',lpad(n::text,8,'0'),lpad(n::text,8,'0'),'Synthetic','Fixture','ACTIVE' FROM generate_series(1,810) n;
    INSERT INTO pg_temp.enrollments SELECT md5('enrollment-'||s.document_number)::uuid,s.school_id,'${f.yearId}',s.id,CASE WHEN s.document_number::int<=405 THEN '${primary}'::uuid ELSE '${secondary}'::uuid END,'ACTIVE','2026-03-09',NULL FROM pg_temp.students s;
    INSERT INTO pg_temp.schedules SELECT md5('schedule-'||id)::uuid,school_id,'GATE','SHIFT',id,'ACTIVE','2026-01-01',NULL,'07:00','07:30','09:00',1 FROM pg_temp.shifts;`);
  for (const table of ['schools','academic_years','accounts','account_roles','students','enrollments','sections','shifts','gate_points','schedules','calendar_days','calendar_overrides','exemptions']) {
    await db.query(`ANALYZE pg_temp.${table}`);
  }
}, 20_000);
afterAll(async () => { await db.end(); });

it('adds only eligible Gate history, preserves existing containers and reruns without changes', async () => {
  await db.query(`INSERT INTO pg_temp.gate_days(id,school_id,school_day,shift_id,state) VALUES ('${primary}','${f.schoolId}','2026-03-09','${primary}','OPEN');
    INSERT INTO pg_temp.calendar_overrides VALUES ('${primary}','${f.schoolId}','${f.yearId}','ACTIVE','2026-03-10','2026-03-10','SHIFT','${primary}',false,1,now());
    UPDATE pg_temp.enrollments SET valid_from='2026-03-11' WHERE student_id=md5('student-810')::uuid;`);
  const hash = await fingerprint();
  await execute('2026-03-09', '2026-03-13', hash);
  const first = await counts();
  expect(first.days).toBe(9); // original + 8 new days; one shift override excluded
  expect(first.expected).toBe(3238);
  expect(first.entries).toBeGreaterThan(2500);
  expect(first.entries).toBeLessThan(first.expected);
  await execute('2026-03-09', '2026-03-13', hash);
  expect(await counts()).toEqual(first);
  expect((await db.query(`SELECT state FROM pg_temp.gate_days WHERE id='${primary}'`)).rows[0].state).toBe('OPEN');
  expect((await db.query(`SELECT count(*)::int n FROM pg_temp.gate_expected WHERE gate_day_id='${primary}'`)).rows[0].n).toBe(0);
  expect((await db.query(`SELECT count(*)::int n FROM pg_temp.gate_entries WHERE credential_id IS NOT NULL OR method<>'MANUAL' OR time_source<>'DECLARED'`)).rows[0].n).toBe(0);
  expect((await db.query(`SELECT count(*)::int n FROM pg_temp.gate_entries ge JOIN pg_temp.gate_days gd ON gd.id=ge.gate_day_id JOIN pg_temp.schedules sc ON sc.id=gd.schedule_version_id WHERE (ge.punctuality='LATE') <> (ge.effective_arrival_at>((gd.school_day+sc.late_from) AT TIME ZONE 'America/Lima'))`)).rows[0].n).toBe(0);
  await expect(execute('2026-03-16', '2026-03-17', '0'.repeat(32))).rejects.toThrow();
  expect(await counts()).toEqual(first);
}, 20_000);

it('excludes national holidays, rejects missing schedules and rolls the month back', async () => {
  const hash = await fingerprint();
  await execute('2026-04-01', '2026-04-03', hash);
  expect((await db.query(`SELECT count(*)::int n FROM pg_temp.gate_days WHERE school_day BETWEEN '2026-04-01' AND '2026-04-03'`)).rows[0].n).toBe(2);
  const before = await counts();
  await db.query("UPDATE pg_temp.schedules SET effective_to='2026-04-30'");
  await expect(execute('2026-05-04', '2026-05-05', hash)).rejects.toThrow();
  expect(await counts()).toEqual(before);
  expect(() => buildHistoryMonth('2026-12-07', '2026-12-08', hash)).toThrow();
});
