import { PERU_NATIONAL_HOLIDAYS } from '../src/server/structure/national_holidays.js';

/** Explicit allowlist for the owner's fictitious Cloudflare roster. */
export const HISTORY_FIXTURE = {
  schoolId: 'd9e88e80-832f-406d-90ec-0340b69b4416',
  yearId: 'b264b018-a3e5-40d3-9bb1-f95d0c2d0719',
  actorId: 'abdb7422-d3f6-4e91-b4e5-88df9cf35e9e',
  gatePointId: '4763309a-cceb-463d-9cf8-10c5241fecfc',
} as const;
const f = HISTORY_FIXTURE;
export const rosterFingerprintSql = `SELECT md5(string_agg(s.id::text||':'||s.document_number||':'||e.id::text||':'||e.section_id::text||':'||e.status||':'||e.valid_from::text||':'||coalesce(e.valid_to::text,''),',' ORDER BY s.id,e.id)) AS roster_fingerprint
  FROM app.students s JOIN app.enrollments e ON e.student_id=s.id AND e.school_id=s.school_id
  WHERE s.school_id='${f.schoolId}' AND e.academic_year_id='${f.yearId}'`;

export function buildHistoryMonth(from: string, to: string, fingerprint: string) {
  if (![from, to].every(s => /^2026-\d{2}-\d{2}$/.test(s) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s)
    || from < '2026-03-09' || to > '2026-12-07' || from > to || from.slice(0,7)!==to.slice(0,7)
    || !/^[a-f0-9]{32}$/.test(fingerprint)) throw new Error('Invalid fixture month or fingerprint');
  const holidays = Object.keys(PERU_NATIONAL_HOLIDAYS).map(d => `'${d}'::date`).join(',');
  const calendar = `WITH candidates AS (
    SELECT d::date AS day,sh.id AS shift_id,sh.level_id,s.timezone,
      coalesce(ov.is_school_day,cd.is_school_day,
        extract(isodow FROM d)<6 AND d::date NOT IN (${holidays})) AS is_school_day
    FROM app.schools s JOIN app.academic_years y ON y.school_id=s.id AND y.id='${f.yearId}'
    JOIN app.shifts sh ON sh.school_id=s.id
    CROSS JOIN LATERAL generate_series(greatest('${from}'::date,y.start_date),least('${to}'::date,y.end_date),interval '1 day') d
    LEFT JOIN app.calendar_days cd ON cd.school_id=s.id AND cd.academic_year_id=y.id AND cd.date=d::date
    LEFT JOIN LATERAL (
      SELECT o.is_school_day FROM app.calendar_overrides o
      WHERE o.school_id=s.id AND o.academic_year_id=y.id AND o.status='ACTIVE'
        AND d::date BETWEEN o.start_date AND o.end_date
        AND (o.scope_type='SCHOOL' OR o.scope_type='SHIFT' AND o.scope_id=sh.id OR o.scope_type='LEVEL' AND o.scope_id=sh.level_id)
      ORDER BY o.precedence DESC,o.created_at DESC,o.id DESC LIMIT 1
    ) ov ON true
    WHERE s.id='${f.schoolId}' AND EXISTS (
      SELECT 1 FROM app.enrollments e JOIN app.sections sec ON sec.id=e.section_id AND sec.school_id=e.school_id
      JOIN app.students st ON st.id=e.student_id AND st.school_id=e.school_id
      WHERE e.school_id=s.id AND e.academic_year_id=y.id AND sec.academic_year_id=y.id AND sec.shift_id=sh.id
        AND e.status IN ('ACTIVE','TRANSFERRED') AND st.status='ACTIVE'
        AND e.valid_from<=d::date AND (e.valid_to IS NULL OR e.valid_to>=d::date))
  ), plans AS (
    SELECT c.*,sc.id AS schedule_id,sc.open_time,sc.late_from,sc.close_time
    FROM candidates c LEFT JOIN LATERAL (
      SELECT id,open_time,late_from,close_time FROM app.schedules sc
      WHERE sc.school_id='${f.schoolId}' AND sc.context='GATE' AND sc.scope_type='SHIFT' AND sc.scope_id=c.shift_id
        AND sc.status='ACTIVE' AND sc.effective_from<=c.day AND (sc.effective_to IS NULL OR sc.effective_to>=c.day)
      ORDER BY sc.effective_from DESC,sc.version DESC LIMIT 1
    ) sc ON true WHERE c.is_school_day
  )`;
  const guard = `DO $fixture$ BEGIN
    IF NOT EXISTS(SELECT 1 FROM app.schools WHERE id='${f.schoolId}' AND name='I.E. Demo Cloudflare · Datos Ficticios' AND timezone='America/Lima')
      OR NOT EXISTS(SELECT 1 FROM app.academic_years WHERE id='${f.yearId}' AND school_id='${f.schoolId}' AND status IN ('OPEN','ACTIVE'))
      OR (SELECT count(*) FROM app.students WHERE school_id='${f.schoolId}')<>810
      OR EXISTS(SELECT 1 FROM app.students WHERE school_id='${f.schoolId}' AND (status<>'ACTIVE' OR document_number IS NULL OR document_number !~ '^[0-9]{8}$' OR document_number NOT BETWEEN '00000001' AND '00000810'))
      OR (${rosterFingerprintSql}) IS DISTINCT FROM '${fingerprint}'
      THEN RAISE EXCEPTION 'Synthetic roster scope changed'; END IF;
    IF '${to}'::date >= (clock_timestamp() AT TIME ZONE 'America/Lima')::date
      OR pg_database_size(current_database())>300*1024*1024 THEN RAISE EXCEPTION 'Historical date or storage guard'; END IF;
    IF NOT EXISTS(SELECT 1 FROM app.accounts a JOIN app.account_roles r ON r.account_id=a.id
      WHERE a.id='${f.actorId}' AND a.active AND r.school_id='${f.schoolId}' AND r.role='ADMIN'
        AND r.valid_from<='${from}' AND (r.valid_to IS NULL OR r.valid_to>='${to}'))
      OR NOT EXISTS(SELECT 1 FROM app.gate_points WHERE id='${f.gatePointId}' AND school_id='${f.schoolId}' AND active)
      THEN RAISE EXCEPTION 'Historical fixture actor or gate unavailable'; END IF;
    IF EXISTS(${calendar} SELECT 1 FROM plans WHERE schedule_id IS NULL OR open_time IS NULL OR late_from IS NULL OR close_time IS NULL
      OR NOT(open_time<late_from AND late_from<close_time)) THEN RAISE EXCEPTION 'Historical schedule unavailable'; END IF;
  END $fixture$`;
  const seed = `${calendar}, new_days AS (
    INSERT INTO app.gate_days(id,school_id,school_day,shift_id,schedule_version_id,state,quality_status,opened_at,opened_by,closed_at,closed_by,version)
    SELECT md5('synthetic-gate-v1|${f.schoolId}|${f.yearId}|'||day||'|'||shift_id)::uuid,
      '${f.schoolId}',day,shift_id,schedule_id,'CLOSED','NORMAL',(day+open_time) AT TIME ZONE timezone,'${f.actorId}',
      (day+close_time) AT TIME ZONE timezone,'${f.actorId}',2 FROM plans
    ON CONFLICT (school_id,school_day,shift_id) DO NOTHING RETURNING *
  ), new_expected AS (
    INSERT INTO app.gate_expected(id,gate_day_id,school_id,student_id,section_id,enrollment_snapshot,exempt,exemption_reason)
    SELECT md5('synthetic-expected-v1|'||gd.id||'|'||s.id)::uuid,gd.id,gd.school_id,s.id,sec.id,
      jsonb_build_object('syntheticFixture','gate-ai-v1','academicYearId',e.academic_year_id,'enrollmentId',e.id,
        'studentCode',s.code,'givenNames',s.given_names,'familyNames',s.family_names,'sectionId',sec.id,'sectionName',sec.name),
      ex.reason IS NOT NULL,ex.reason
    FROM new_days gd JOIN app.enrollments e ON e.school_id=gd.school_id AND e.academic_year_id='${f.yearId}'
    JOIN app.sections sec ON sec.id=e.section_id AND sec.school_id=e.school_id AND sec.academic_year_id=e.academic_year_id AND sec.shift_id=gd.shift_id
    JOIN app.students s ON s.id=e.student_id AND s.school_id=e.school_id AND s.status='ACTIVE'
    LEFT JOIN LATERAL (SELECT reason FROM app.exemptions x WHERE x.school_id=e.school_id AND x.student_id=s.id
      AND x.context IN ('GATE','ALL') AND x.status='APPROVED' AND gd.school_day BETWEEN x.start_date AND x.end_date LIMIT 1) ex ON true
    WHERE e.status IN ('ACTIVE','TRANSFERRED') AND e.valid_from<=gd.school_day AND (e.valid_to IS NULL OR e.valid_to>=gd.school_day)
    RETURNING *
  ), marks AS (
    SELECT x.*,gd.school_day,sc.open_time,sc.late_from,sc.close_time,
      (('x'||left(md5('presence|'||x.student_id||'|'||gd.school_day),8))::bit(32)::bigint%100) AS score,
      (('x'||left(md5('late|'||x.student_id||'|'||gd.school_day),8))::bit(32)::bigint%100) AS late_score
    FROM new_expected x JOIN new_days gd ON gd.id=x.gate_day_id JOIN app.schedules sc ON sc.id=gd.schedule_version_id
  ), entries AS (
    INSERT INTO app.gate_entries(id,school_id,gate_day_id,gate_point_id,student_id,credential_id,observed_at,recorded_at,effective_arrival_at,time_source,punctuality,justification,method,actor_id,status)
    SELECT md5('synthetic-entry-v1|'||gate_day_id||'|'||student_id)::uuid,school_id,gate_day_id,'${f.gatePointId}',student_id,NULL,
      clock_timestamp(),clock_timestamp(),
      (school_day + CASE WHEN late_score<8+extract(month FROM school_day)::int%5*2
        THEN late_from+(close_time-late_from)*(0.01+(score%15)::double precision/100)
        ELSE open_time+(late_from-open_time)*(0.1+(score%80)::double precision/100) END) AT TIME ZONE 'America/Lima',
      'DECLARED',CASE WHEN late_score<8+extract(month FROM school_day)::int%5*2 THEN 'LATE' ELSE 'ON_TIME' END,
      'NONE','MANUAL','${f.actorId}','ACTIVE'
    FROM marks WHERE NOT exempt AND score<93+extract(month FROM school_day)::int%4
    RETURNING id
  ) SELECT (SELECT count(*)::int FROM new_days) AS inserted_days,
    (SELECT count(*)::int FROM new_expected) AS inserted_expected,(SELECT count(*)::int FROM entries) AS inserted_entries`;
  return { from, to, statements: [
    "SET LOCAL lock_timeout='5s'", "SET LOCAL statement_timeout='60s'", 'SET LOCAL jit=off',
    `SELECT pg_advisory_xact_lock(hashtextextended('structure:${f.schoolId}',0))`,
    'LOCK TABLE app.students,app.enrollments,app.sections,app.account_roles,app.accounts,app.schedules,app.calendar_days,app.calendar_overrides,app.exemptions IN SHARE MODE',
    guard, seed,
  ] };
}

if (process.argv.includes('--help')) {
  console.log('Usage: npx tsx tools/synthetic_gate_history.ts --json-plan <roster-md5>\nPrints reviewed, additive monthly SQL for the allowlisted synthetic demo (2026-03-09..2026-12-07). It does not connect to a database or execute writes. Use each statements array in one transaction through the Neon connector; inspect returned counts. Existing day/shift containers are skipped entirely.');
} else if (process.argv.includes('--json-plan')) {
  const hash = process.argv[process.argv.indexOf('--json-plan')+1];
  const plans = Array.from({ length: 10 }, (_, i) => {
    const month = String(i+3).padStart(2,'0');
    const from = i===0 ? '2026-03-09' : `2026-${month}-01`;
    const to = i===9 ? '2026-12-07' : new Date(Date.UTC(2026,i+3,0)).toISOString().slice(0,10);
    return buildHistoryMonth(from,to,hash);
  });
  console.log(JSON.stringify(plans));
}
