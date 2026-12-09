import { describe, it, expect, beforeEach } from 'vitest';
import { getAppPool } from '../../src/server/db/pool.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { StructureService } from '../../src/server/structure/structure_service.js';
import { StudentService } from '../../src/server/students/student_service.js';
import { GateService } from '../../src/server/gate/gate_service.js';

const pool = getAppPool();

describe('Apertura automática programada de jornadas de Puerta', () => {
  let clock: ControlledTestClock;
  let authService: AuthService;
  let structureService: StructureService;
  let studentService: StudentService;
  let gateService: GateService;

  const schoolId = '00000000-0000-4000-8000-000000000141';
  const adminEmail = 'admin.autoopen@colegio-test.edu.pe';

  let adminAccountId: string;
  let academicYearId: string;
  let levelPrimariaId: string;
  let levelSecundariaId: string;
  let shiftMananaId: string;
  let shiftTardeId: string;
  let shiftVacioId: string;
  let activeMananaScheduleId: string;
  let studentMananaId: string;
  let studentExemptId: string;

  beforeEach(async () => {
    // Lunes 2026-03-02 07:00:00 Lima (12:00:00 UTC)
    clock = new ControlledTestClock('2026-03-02T12:00:00.000Z');
    authService = new AuthService(pool, clock, 'test-secret-key-for-session-tokens-min-32-chars');
    structureService = new StructureService(pool, clock, authService);
    studentService = new StudentService(pool, clock, authService);
    gateService = new GateService(pool, clock, authService, structureService, studentService);

    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, gate_enabled, class_enabled, support_contact, version)
       VALUES ($1, 'Colegio Auto Apertura Test', 'America/Lima', 'ACTIVE', TRUE, TRUE, 'soporte@autoopen.edu.pe', 1)
       ON CONFLICT (id) DO UPDATE SET status = 'ACTIVE', gate_enabled = TRUE, class_enabled = TRUE, timezone = 'America/Lima'`,
      [schoolId]
    );

    await pool.query(`DELETE FROM app.scan_previews WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.scan_contexts WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.gate_entries WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.gate_expected WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.gate_days WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.gate_points WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.schedules WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.exemptions WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.enrollments WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.students WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.sections WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.shifts WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.grades WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.levels WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.calendar_overrides WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.calendar_days WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.academic_years WHERE school_id = $1`, [schoolId]).catch(() => {});

    const passwordHash = authService.hashPassword('AdminAutoOpen2026!');
    const accRes = await pool.query<{ id: string }>(
      `INSERT INTO app.accounts (
         auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
       ) VALUES ('LOCAL', $1, $1, 'Admin', 'AutoOpen', TRUE, 1, $2)
       ON CONFLICT (email) DO UPDATE SET password_hash = $2, active = TRUE
       RETURNING id`,
      [adminEmail, passwordHash]
    );
    adminAccountId = accRes.rows[0].id;
    await pool.query(`DELETE FROM app.account_roles WHERE account_id = $1`, [adminAccountId]);
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, 'ADMIN', '2026-01-01')`,
      [adminAccountId, schoolId]
    );

    const yearRes = await pool.query<{ id: string }>(
      `INSERT INTO app.academic_years (school_id, name, start_date, end_date, status, version)
       VALUES ($1, '2026', '2026-03-01', '2026-12-20', 'OPEN', 1) RETURNING id`,
      [schoolId]
    );
    academicYearId = yearRes.rows[0].id;

    const levP = await pool.query<{ id: string }>(
      `INSERT INTO app.levels (school_id, name, code, version) VALUES ($1, 'Primaria', 'PRI', 1) RETURNING id`,
      [schoolId]
    );
    levelPrimariaId = levP.rows[0].id;

    const levS = await pool.query<{ id: string }>(
      `INSERT INTO app.levels (school_id, name, code, version) VALUES ($1, 'Secundaria', 'SEC', 1) RETURNING id`,
      [schoolId]
    );
    levelSecundariaId = levS.rows[0].id;

    const shM = await pool.query<{ id: string }>(
      `INSERT INTO app.shifts (school_id, level_id, name, code, version) VALUES ($1, $2, 'Mañana', 'MANANA', 1) RETURNING id`,
      [schoolId, levelPrimariaId]
    );
    shiftMananaId = shM.rows[0].id;

    const shV = await pool.query<{ id: string }>(
      `INSERT INTO app.shifts (school_id, level_id, name, code, version) VALUES ($1, $2, 'Mañana Vacío', 'MAN_VAC', 1) RETURNING id`,
      [schoolId, levelPrimariaId]
    );
    shiftVacioId = shV.rows[0].id;

    const shT = await pool.query<{ id: string }>(
      `INSERT INTO app.shifts (school_id, level_id, name, code, version) VALUES ($1, $2, 'Tarde', 'TARDE', 1) RETURNING id`,
      [schoolId, levelSecundariaId]
    );
    shiftTardeId = shT.rows[0].id;

    const grP = await pool.query<{ id: string }>(
      `INSERT INTO app.grades (school_id, level_id, name, code, version) VALUES ($1, $2, '1.° Primaria', '1P', 1) RETURNING id`,
      [schoolId, levelPrimariaId]
    );
    const grS = await pool.query<{ id: string }>(
      `INSERT INTO app.grades (school_id, level_id, name, code, version) VALUES ($1, $2, '1.° Secundaria', '1S', 1) RETURNING id`,
      [schoolId, levelSecundariaId]
    );

    const secM = await pool.query<{ id: string }>(
      `INSERT INTO app.sections (school_id, academic_year_id, grade_id, shift_id, name, code, version)
       VALUES ($1, $2, $3, $4, 'A', '1P-A', 1) RETURNING id`,
      [schoolId, academicYearId, grP.rows[0].id, shiftMananaId]
    );
    const secT = await pool.query<{ id: string }>(
      `INSERT INTO app.sections (school_id, academic_year_id, grade_id, shift_id, name, code, version)
       VALUES ($1, $2, $3, $4, 'A', '1S-A', 1) RETURNING id`,
      [schoolId, academicYearId, grS.rows[0].id, shiftTardeId]
    );

    // Horario reemplazado previo (06:00) no debe activar apertura prematura frente al vigente (07:15)
    await pool.query(
      `INSERT INTO app.schedules (
         school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
       ) VALUES ($1, 'GATE', 'SHIFT', $2, '2026-03-01', '06:00:00', '06:30:00', '08:00:00', 'AT_ARRIVAL', 'SUPERSEDED', 1)`,
      [schoolId, shiftMananaId]
    );
    const activeManana = await pool.query<{ id: string }>(
      `INSERT INTO app.schedules (
         school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
       ) VALUES ($1, 'GATE', 'SHIFT', $2, '2026-03-01', '07:15:00', '07:45:00', '08:30:00', 'AT_ARRIVAL', 'ACTIVE', 2) RETURNING id`,
      [schoolId, shiftMananaId]
    );
    activeMananaScheduleId = activeManana.rows[0].id;

    // Turno vacío también con horario activo, pero sin estudiantes matriculados
    await pool.query(
      `INSERT INTO app.schedules (
         school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
       ) VALUES ($1, 'GATE', 'SHIFT', $2, '2026-03-01', '07:00:00', '07:30:00', '08:30:00', 'AT_ARRIVAL', 'ACTIVE', 1)`,
      [schoolId, shiftVacioId]
    );

    // Turno tarde: 12:45 a 14:00
    await pool.query(
      `INSERT INTO app.schedules (
         school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
       ) VALUES ($1, 'GATE', 'SHIFT', $2, '2026-03-01', '12:45:00', '13:15:00', '14:00:00', 'AT_ARRIVAL', 'ACTIVE', 1)`,
      [schoolId, shiftTardeId]
    );

    const s1 = await studentService.createStudent(adminAccountId, schoolId, {
      documentNumber: '99000001',
      givenNames: 'Demo',
      familyNames: 'Uno',
    });
    studentMananaId = s1.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, student_id, section_id, academic_year_id, valid_from, status, version)
       VALUES ($1, $2, $3, $4, '2026-03-01', 'ACTIVE', 1)`,
      [schoolId, studentMananaId, secM.rows[0].id, academicYearId]
    );

    const s2 = await studentService.createStudent(adminAccountId, schoolId, {
      documentNumber: '99000002',
      givenNames: 'Demo',
      familyNames: 'Exento',
    });
    studentExemptId = s2.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, student_id, section_id, academic_year_id, valid_from, status, version)
       VALUES ($1, $2, $3, $4, '2026-03-01', 'ACTIVE', 1)`,
      [schoolId, studentExemptId, secM.rows[0].id, academicYearId]
    );
    await pool.query(
      `INSERT INTO app.exemptions (school_id, student_id, context, start_date, end_date, reason, status, version)
       VALUES ($1, $2, 'GATE', '2026-03-01', '2026-03-31', 'Exención de prueba', 'APPROVED', 1)`,
      [schoolId, studentExemptId]
    );

    const s3 = await studentService.createStudent(adminAccountId, schoolId, {
      documentNumber: '99000003',
      givenNames: 'Demo',
      familyNames: 'Tarde',
    });
    await pool.query(
      `INSERT INTO app.enrollments (school_id, student_id, section_id, academic_year_id, valid_from, status, version)
       VALUES ($1, $2, $3, $4, '2026-03-01', 'ACTIVE', 1)`,
      [schoolId, s3.id, secT.rows[0].id, academicYearId]
    );
  });

  it('opens 480 students with a constant query budget and preserves snapshot and exemptions', async () => {
    const section = await pool.query(`SELECT section_id FROM app.enrollments WHERE school_id=$1 AND student_id=$2`, [schoolId, studentMananaId]);
    await pool.query(`WITH students AS (
      INSERT INTO app.students(school_id,code,given_names,family_names,status)
      SELECT $1,'BULK-'||n,'Synthetic','Student '||n,'ACTIVE' FROM generate_series(1,478) n RETURNING id
    ) INSERT INTO app.enrollments(school_id,student_id,section_id,academic_year_id,valid_from,status,version)
      SELECT $1,id,$2,$3,'2026-03-01','ACTIVE',1 FROM students`, [schoolId,section.rows[0].section_id,academicYearId]);
    let statements=0;
    const countedPool = {
      query: pool.query.bind(pool),
      connect: async () => {
        const client=await pool.connect();
        return {query: (sql: string, args?: unknown[]) => {statements++; return client.query(sql,args);},release:()=>client.release()};
      },
    };
    const service = new GateService(countedPool as any,clock,authService,structureService,studentService);
    clock.set('2026-03-02T12:15:00.000Z');
    const result=await service.openDueGateDays({schoolIds:[schoolId]});
    expect(result.opened).toBe(1);
    expect(statements).toBeLessThan(40);
    const saved=await pool.query(`SELECT count(*)::int AS total,count(*) FILTER (WHERE exempt)::int AS exempt,
      bool_and(enrollment_snapshot ?& ARRAY['studentCode','givenNames','familyNames','sectionId','sectionName','sectionCode','gradeName','gradeCode','levelName','levelCode','enrollmentId']) AS complete
      FROM app.gate_expected WHERE gate_day_id IN (SELECT id FROM app.gate_days WHERE school_id=$1 AND school_day='2026-03-02')`,[schoolId]);
    expect(saved.rows[0]).toEqual({total:480,exempt:1,complete:true});
  });

  it('abre cada turno al llegar su hora open_time en día lectivo con idempotencia y auditoría SCHEDULED', async () => {
    // 07:14:59.999 Lima -> aún no llega open_time (07:15)
    clock.set('2026-03-02T12:14:59.999Z');
    const early = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(early.opened).toBe(0);

    // 07:15:00.000 Lima -> abre Mañana, omite Tarde (12:45) y no falla por turno vacío
    clock.set('2026-03-02T12:15:00.000Z');
    const concurrent = await Promise.all([
      gateService.openDueGateDays({ schoolIds: [schoolId] }),
      gateService.openDueGateDays({ schoolIds: [schoolId] }),
    ]);
    expect(concurrent.reduce((sum, r) => sum + r.opened, 0)).toBe(1);

    const daysAfterMorning = await pool.query<{
      id: string;
      shift_id: string;
      state: string;
      opened_by: string | null;
      schedule_version_id: string | null;
    }>(
      `SELECT id, shift_id, state, opened_by, schedule_version_id
       FROM app.gate_days
       WHERE school_id = $1 AND school_day = '2026-03-02'`,
      [schoolId]
    );
    expect(daysAfterMorning.rows).toHaveLength(1);
    expect(daysAfterMorning.rows[0]).toMatchObject({
      shift_id: shiftMananaId,
      state: 'OPEN',
      opened_by: null,
      schedule_version_id: activeMananaScheduleId,
    });

    const expectedRows = await pool.query<{ student_id: string; exempt: boolean }>(
      `SELECT student_id, exempt FROM app.gate_expected WHERE gate_day_id = $1`,
      [daysAfterMorning.rows[0].id]
    );
    expect(expectedRows.rows).toHaveLength(2);
    expect(expectedRows.rows.find((r) => r.student_id === studentMananaId)?.exempt).toBe(false);
    expect(expectedRows.rows.find((r) => r.student_id === studentExemptId)?.exempt).toBe(true);

    const auditRows = await pool.query<{ actor_id: string | null; reason: string; details: Record<string, unknown> }>(
      `SELECT actor_id, reason, details FROM app.audit_events
       WHERE object_id = $1 AND action = 'GATE_DAY_OPENED'`,
      [daysAfterMorning.rows[0].id]
    );
    expect(auditRows.rows).toHaveLength(1);
    expect(auditRows.rows[0]).toMatchObject({
      actor_id: null,
      reason: 'Apertura automática por horario de puerta',
      details: { origin: 'SCHEDULED', totalExpected: 2, totalExempt: 1 },
    });

    // 12:45:00.000 Lima -> ahora abre Tarde automáticamente
    clock.set('2026-03-02T17:45:00.000Z');
    const afternoon = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(afternoon.opened).toBe(1);

    const allDays = await pool.query<{ shift_id: string }>(
      `SELECT shift_id FROM app.gate_days WHERE school_id = $1 AND school_day = '2026-03-02'`,
      [schoolId]
    );
    expect(allDays.rows.map((r) => r.shift_id).sort()).toEqual([shiftMananaId, shiftTardeId].sort());
  });

  it('respeta apertura manual previa del Administrador y no abre tras cierre, feriados o puerta apagada', async () => {
    // 1. Administrador abre manualmente a las 06:40 Lima antes de open_time (07:15)
    clock.set('2026-03-02T11:40:00.000Z');
    const manual = await gateService.createGateDay(adminAccountId, schoolId, {
      shiftId: shiftMananaId,
      schoolDay: '2026-03-02',
    });
    expect(manual.state).toBe('OPEN');

    // A las 07:20 Lima no debe duplicar ni sobrescribir la apertura manual
    clock.set('2026-03-02T12:20:00.000Z');
    const passAtOpen = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(passAtOpen.opened).toBe(0);
    const savedManual = await pool.query<{ opened_by: string | null }>(
      `SELECT opened_by FROM app.gate_days WHERE id = $1`,
      [manual.id]
    );
    expect(savedManual.rows[0].opened_by).toBe(adminAccountId);

    // 2. A las 14:00:00 Lima (exactamente close_time de Tarde) ya no abre Tarde
    clock.set('2026-03-02T19:00:00.000Z');
    const pastClose = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(pastClose.opened).toBe(0);

    // 3. Feriado nacional (2026-12-08 Inmaculada Concepción) en horario de Mañana -> no abre
    clock.set('2026-12-08T12:30:00.000Z');
    const holidayRun = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(holidayRun.opened).toBe(0);

    // 4. Con canal Puerta apagado en un día lectivo válido -> no abre
    await pool.query(`UPDATE app.schools SET gate_enabled = FALSE, class_enabled = TRUE WHERE id = $1`, [schoolId]);
    clock.set('2026-03-03T12:30:00.000Z');
    const disabledRun = await gateService.openDueGateDays({ schoolIds: [schoolId] });
    expect(disabledRun.opened).toBe(0);
  });
});
