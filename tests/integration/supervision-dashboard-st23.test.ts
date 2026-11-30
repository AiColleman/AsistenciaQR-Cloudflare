import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { ClassroomService } from '../../src/server/classroom/classroom_service.js';
import { getAppPool } from '../../src/server/db/pool.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { DashboardService } from '../../src/server/supervision/dashboard_service.js';

const pool = getAppPool();
const schoolId = randomUUID();
const adminAccountId = randomUUID();
const year = randomUUID();
const levelPrimariaId = randomUUID();
const secondary = randomUUID();
const grade = randomUUID();
const upperGrade = randomUUID();
const shiftMananaId = randomUUID();
const upperShift = randomUUID();
const section1Id = randomUUID();
const upperSection = randomUUID();
const student1Id = randomUUID();
const student2Id = randomUUID();
const schoolDay = '2026-10-15';
const clock = new ControlledTestClock('2026-10-15T14:00:00Z');
const classroomService = { getClassroomBoard: async (): Promise<never> => { throw new Error('Unexpected Aula query'); } };
let seeded = false;

describe('ST-23 isolated PostgreSQL supervision', () => {
  beforeEach(async () => {
    const connection = pool.options.connectionString;
    if (connection && !['localhost', '127.0.0.1', '[::1]'].includes(new URL(connection).hostname)) {
      throw new Error('Requires local PostgreSQL for synthetic fixtures');
    }
    await pool.query(`INSERT INTO app.schools (id, name, timezone, status) VALUES ($1, 'Colegio sintético ST23', 'America/Lima', 'ACTIVE')`, [schoolId]);
    seeded = true;
    await pool.query(`INSERT INTO app.accounts (id, auth_provider, auth_subject, email, given_names, family_names, active)
      VALUES ($1, 'LOCAL', $2, $2, 'Administrador', 'Sintético', true)`, [adminAccountId, `st23-${schoolId}@example.test`]);
    await pool.query(`INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
      VALUES ($1, $2, 'ADMIN', '2026-01-01')`, [adminAccountId, schoolId]);
    await pool.query(`INSERT INTO app.academic_years (id, school_id, name, start_date, end_date, status)
      VALUES ($1, $2, '2026', '2026-03-01', '2026-12-20', 'ACTIVE')`, [year, schoolId]);
    await pool.query(`INSERT INTO app.levels (id, school_id, name, code)
      VALUES ($1, $3, 'Primaria', 'PRI'), ($2, $3, 'Secundaria', 'SEC')`, [levelPrimariaId, secondary, schoolId]);
    await pool.query(`INSERT INTO app.shifts (id, school_id, level_id, code, name)
      VALUES ($1, $5, $3, 'MAN', 'Mañana'), ($2, $5, $4, 'TAR', 'Tarde')`, [shiftMananaId, upperShift, levelPrimariaId, secondary, schoolId]);
    await pool.query(`INSERT INTO app.grades (id, school_id, level_id, code, name)
      VALUES ($1, $5, $3, 'P2', '2.º'), ($2, $5, $4, 'S1', '1.º')`, [grade, upperGrade, levelPrimariaId, secondary, schoolId]);
    await pool.query(`INSERT INTO app.sections (id, school_id, grade_id, academic_year_id, shift_id, name)
      VALUES ($1, $7, $3, $8, $5, 'B'), ($2, $7, $4, $8, $6, 'A')`,
      [section1Id, upperSection, grade, upperGrade, shiftMananaId, upperShift, schoolId, year]);
    await pool.query(`INSERT INTO app.students (id, school_id, code, given_names, family_names, status)
      VALUES ($1, $3, 'STU-001', 'Estudiante', 'Uno', 'ACTIVE'), ($2, $3, 'STU-002', 'Estudiante', 'Dos', 'ACTIVE')`,
      [student1Id, student2Id, schoolId]);
    await pool.query(`INSERT INTO app.enrollments (school_id, student_id, academic_year_id, section_id, valid_from, status)
      VALUES ($1, $4, $2, $3, '2026-03-01', 'ACTIVE'), ($1, $5, $2, $3, '2026-03-01', 'ACTIVE')`,
      [schoolId, year, section1Id, student1Id, student2Id]);
  });

  afterEach(async () => {
    if (!seeded) return;
    for (const table of ['corrections', 'class_results', 'class_sessions', 'gate_entries', 'gate_days',
      'gate_points', 'enrollments', 'students', 'sections', 'grades', 'shifts', 'levels', 'academic_years', 'account_roles']) {
      await pool.query(`DELETE FROM app.${table} WHERE school_id = $1`, [schoolId]);
    }
    await pool.query('DELETE FROM app.accounts WHERE id = $1', [adminAccountId]);
    await pool.query('DELETE FROM app.schools WHERE id = $1', [schoolId]);
    seeded = false;
  });

  it('ST-23 reads Gate by level with Aula disabled, including zero, snapshots and unresolved quality', async () => {
    const dashboard = new DashboardService(pool, clock, classroomService);
    const scope = {
      actorId: adminAccountId, schoolId, schoolDay, timezone: 'America/Lima', token: 'synthetic',
      gateEnabled: true, classEnabled: false,
    };
    const filters = { channel: 'GATE' as const, schoolDay, levelId: levelPrimariaId };
    await pool.query('UPDATE app.schools SET class_enabled = false WHERE id = $1', [schoolId]);
    try {
      const planned = await dashboard.board(scope, filters);
      expect(planned.sections).toMatchObject([{ sectionId: section1Id, state: 'NOT_STARTED', expected: 2, entries: 0, pending: 2 }]);
      expect(planned.sectionOptions.map((row) => row.sectionId)).toEqual([section1Id]);
      const day = await pool.query(
        `INSERT INTO app.gate_days (school_id, school_day, shift_id, state)
         VALUES ($1, $2, $3, 'OPEN') RETURNING id`, [schoolId, schoolDay, shiftMananaId],
      );
      const gateDayId = day.rows[0].id;
      await pool.query(
        `INSERT INTO app.gate_expected (gate_day_id, school_id, student_id, section_id, enrollment_snapshot)
         VALUES ($1, $2, $3, $5, '{}'), ($1, $2, $4, $5, '{}')`,
        [gateDayId, schoolId, student1Id, student2Id, section1Id],
      );
      const point = await pool.query(
        `INSERT INTO app.gate_points (school_id, code, name, active) VALUES ($1, 'ST23', 'Control sintético', true) RETURNING id`, [schoolId],
      );
      await pool.query(
        `INSERT INTO app.gate_entries
           (school_id, gate_day_id, gate_point_id, student_id, observed_at, effective_arrival_at, method, actor_id)
         VALUES ($1, $2, $3, $4, $5, $5, 'QR', $6)`,
        [schoolId, gateDayId, point.rows[0].id, student1Id, clock.nowUtc(), adminAccountId],
      );
      const current = await dashboard.board(scope, filters);
      expect(current.sections).toMatchObject([{ sectionId: section1Id, state: 'OPEN', expected: 2, entries: 1, pending: 1 }]);
      expect(current.recent).toHaveLength(1);
      const dailyReport = await dashboard.reportDay(scope, { channel: 'GATE', schoolDay, sectionId: section1Id });
      expect(dailyReport).toMatchObject({
        channel: 'GATE',
        sections: [{ sectionId: section1Id, onTime: 0, late: 0, undetermined: 1, withoutEntry: 1 }],
        students: expect.arrayContaining([
          { id: student1Id, name: 'Estudiante Uno', status: 'UNDETERMINED', recordedAt: clock.nowUtc() },
          { id: student2Id, name: 'Estudiante Dos', status: 'WITHOUT_ENTRY', recordedAt: null },
        ]),
      });
      const totals = await dashboard.reportDay(scope, { channel: 'GATE', schoolDay });
      expect(totals).not.toHaveProperty('students');
      const pending = await dashboard.pending(scope, schoolDay, section1Id);
      expect(pending.students).toMatchObject([{ code: 'STU-002' }]);
      const exportRequest = { context: 'GATE' as const, format: 'CSV' as const, from: schoolDay, to: schoolDay, levelId: levelPrimariaId };
      const reportScope = await dashboard.reportScope(pool, scope, exportRequest);
      expect(reportScope.sections).toEqual([section1Id]);
      const records = await dashboard.gateReport(pool, scope, exportRequest, reportScope.sections);
      expect(records).toHaveLength(2);
      expect(records.every((item) => item.classroom === null && item.sectionId === section1Id)).toBe(true);
      const classroomRows = await pool.query('SELECT id FROM app.class_sessions WHERE school_id = $1', [schoolId]);
      expect(classroomRows.rowCount).toBe(0);
      await pool.query(`UPDATE app.gate_days SET quality_status = 'REQUIRES_REVIEW' WHERE id = $1`, [gateDayId]);
      expect((await dashboard.board(scope, filters)).sections[0]).toMatchObject({ pending: null });
      expect(await dashboard.reportDay(scope, { channel: 'GATE', schoolDay, sectionId: section1Id })).toMatchObject({
        sections: [{ withoutEntry: null, state: 'REVIEW' }],
        students: [{ id: student1Id }],
      });
      await expect(dashboard.gateReport(pool, scope, exportRequest, reportScope.sections)).rejects.toThrow('en revisión');
    } finally {
      await pool.query('UPDATE app.schools SET class_enabled = true WHERE id = $1', [schoolId]);
    }
  });

  it('reports Aula by school weekday without creating sessions or assuming absences', async () => {
    const dashboard = new DashboardService(pool, clock, classroomService);
    const scope = {
      actorId: adminAccountId, schoolId, schoolDay, timezone: 'America/Lima', token: 'synthetic',
      gateEnabled: false, classEnabled: true,
    };
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO app.class_sessions (school_id, section_id, school_day, state, opened_at)
       VALUES ($1, $2, '2026-10-13', 'OPEN', $3), ($1, $2, $4, 'CLOSED', $3) RETURNING id`,
      [schoolId, section1Id, clock.nowUtc(), schoolDay],
    );
    await pool.query(
      `INSERT INTO app.class_roster (session_id, school_id, student_id, enrollment_snapshot)
       VALUES ($1, $2, $3, '{}'), ($1, $2, $4, '{}')`,
      [rows[1].id, schoolId, student1Id, student2Id],
    );
    await pool.query(
      `INSERT INTO app.class_results (school_id, session_id, student_id, school_day, recorded_at, presence)
       VALUES ($1, $2, $3, $4, $5, 'PRESENT')`,
      [schoolId, rows[1].id, student1Id, schoolDay, clock.nowUtc()],
    );

    const calendar = await dashboard.reportCalendar(scope, { channel: 'CLASS', period: '2026-10' });
    expect(calendar.sections.find((section) => section.id === section1Id)).toMatchObject({
      levelId: levelPrimariaId,
      days: {
        '2026-10-12': 'NOT_TAKEN',
        '2026-10-13': 'UNCLOSED',
        '2026-10-14': 'NOT_TAKEN',
        [schoolDay]: 'CLOSED',
      },
    });
    expect(calendar.sections.every((section) => !('2026-10-11' in section.days))).toBe(true);
    expect(await dashboard.reportDay(scope, { channel: 'CLASS', schoolDay, sectionId: section1Id })).toMatchObject({
      status: 'CLOSED',
      students: expect.arrayContaining([
        { id: student1Id, name: 'Estudiante Uno', status: 'PRESENT', recordedAt: clock.nowUtc() },
        { id: student2Id, name: 'Estudiante Dos', status: 'NOT_REGISTERED', recordedAt: null },
      ]),
    });
    expect(await dashboard.reportDay(scope, { channel: 'CLASS', schoolDay: '2026-10-14', sectionId: section1Id }))
      .toMatchObject({ status: 'NOT_TAKEN', students: [] });
    await expect(dashboard.reportDay(scope, { channel: 'CLASS', schoolDay, sectionId: randomUUID() }))
      .rejects.toMatchObject({ statusCode: 404 });
    expect((await pool.query('SELECT id FROM app.class_sessions WHERE school_id = $1', [schoolId])).rowCount).toBe(2);
  });

  it('ST-23 resolves targetless class requests and returns the disclosed replacement from the same roster', async () => {
    const auth = new AuthService(pool, clock, 'synthetic-st23-test-secret-0123456789abcdef');
    const dashboard = new DashboardService(pool, clock, new ClassroomService(pool, clock, auth));
    const scope = {
      actorId: adminAccountId, schoolId, schoolDay, timezone: 'America/Lima', token: 'synthetic',
      gateEnabled: false, classEnabled: true,
    };
    await pool.query('UPDATE app.schools SET gate_enabled = false WHERE id = $1', [schoolId]);
    const session = await pool.query(
      `INSERT INTO app.class_sessions (school_id, section_id, school_day, state)
       VALUES ($1, $2, $3, 'CLOSED') RETURNING id`, [schoolId, section1Id, schoolDay],
    );
    const sessionId = session.rows[0].id;
    await pool.query(
      `INSERT INTO app.class_roster (session_id, school_id, student_id, enrollment_snapshot)
       VALUES ($1, $2, $3, '{}'), ($1, $2, $4, '{}')`,
      [sessionId, schoolId, student1Id, student2Id],
    );
    await pool.query(
      `INSERT INTO app.class_results (school_id, session_id, student_id, school_day, presence, justification)
       VALUES ($1, $2, $3, $4, 'PRESENT', 'JUSTIFIED')`, [schoolId, sessionId, student1Id, schoolDay],
    );
    await pool.query(
      `INSERT INTO app.corrections
         (school_id, context, student_id, school_day, type, requested_change, reason, requested_by)
       VALUES ($1, 'CLASS', $2, $3, 'JUSTIFICATION', '{"justification":"JUSTIFIED"}', 'Solicitud sintética', $4),
              ($1, 'CLASS', $2, $3, 'WRONG_STUDENT', $5, 'Reemplazo sintético', $4)`,
      [schoolId, student1Id, schoolDay, adminAccountId, JSON.stringify({ replacementStudentId: student2Id })],
    );
    const result = await dashboard.board(scope, { channel: 'CLASS', schoolDay, levelId: levelPrimariaId });
    expect(result.requests).toEqual(expect.arrayContaining([
      expect.objectContaining({
        type: 'JUSTIFICATION', sectionId: section1Id, sessionState: 'CLOSED',
        currentPresence: 'PRESENT', currentJustification: 'JUSTIFIED',
      }),
      expect.objectContaining({
        type: 'WRONG_STUDENT', studentName: 'Estudiante Uno', replacementName: 'Estudiante Dos',
        replacementPresence: null, currentPresence: 'PRESENT',
      }),
    ]));
  });
});
