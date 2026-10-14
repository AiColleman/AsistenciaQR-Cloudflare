import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import { StructureService } from '../structure/structure_service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../contracts/errors.js';

export interface CreateGatePointInput {
  code: string;
  name: string;
}

export interface GatePointSummary {
  id: string;
  schoolId: string;
  code: string;
  name: string;
  active: boolean;
  version: number;
  createdAt: string;
}

export interface CreateExemptionInput {
  studentId: string;
  context: 'GATE' | 'CLASS' | 'ALL';
  startDate: string;
  endDate: string;
  reason: string;
}

export interface ExemptionSummary {
  id: string;
  schoolId: string;
  studentId: string;
  context: 'GATE' | 'CLASS' | 'ALL';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'APPROVED' | 'REVOKED';
  version: number;
  createdAt: string;
}

export interface CreateGateDayInput {
  shiftId: string;
  schoolDay: string;
}

export interface GateDaySummary {
  id: string;
  schoolId: string;
  schoolDay: string;
  shiftId: string;
  scheduleVersionId: string | null;
  state: 'OPEN' | 'CLOSING' | 'CLOSED' | 'CANCELLED';
  qualityStatus: 'NORMAL' | 'REQUIRES_REVIEW' | 'CONTINGENCY';
  totalExpected: number;
  totalExempt: number;
  openedAt: string;
  closedAt: string | null;
  version: number;
}

export interface GateExpectedStudent {
  id: string;
  gateDayId: string;
  studentId: string;
  sectionId: string;
  exempt: boolean;
  exemptionReason: string | null;
  enrollmentSnapshot: any;
  createdAt: string;
}

export class GateService {
  private pool: Pool;
  private clock: Clock;
  private authService: AuthService;
  private structureService: StructureService;

  constructor(
    pool: Pool,
    clock: Clock,
    authService: AuthService,
    structureService: StructureService
  ) {
    this.pool = pool;
    this.clock = clock;
    this.authService = authService;
    this.structureService = structureService;
  }

  /**
   * Verifica que el actor tenga rol ADMIN vigente en la escuela.
   */
  private async assertAdmin(actorId: string, schoolId: string): Promise<void> {
    const today = this.clock.todaySchoolDay();
    const res = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role = 'ADMIN'
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    if (res.rows.length === 0) {
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar puerta');
    }
  }

  /**
   * Registra un punto físico de ingreso en la escuela (RF-GAT-02).
   */
  async createGatePoint(
    actorId: string,
    schoolId: string,
    input: CreateGatePointInput
  ): Promise<GatePointSummary> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.code || input.code.trim().length === 0) {
      throw new ValidationError('El código del punto de ingreso es obligatorio');
    }
    if (!input.name || input.name.trim().length === 0) {
      throw new ValidationError('El nombre del punto de ingreso es obligatorio');
    }

    const code = input.code.trim().toUpperCase();
    const name = input.name.trim();

    try {
      const res = await this.pool.query(
        `INSERT INTO app.gate_points (school_id, code, name, active, version)
         VALUES ($1, $2, $3, TRUE, 1)
         RETURNING *`,
        [schoolId, code, name]
      );
      const row = res.rows[0];
      return {
        id: row.id,
        schoolId: row.school_id,
        code: row.code,
        name: row.name,
        active: row.active,
        version: row.version,
        createdAt: new Date(row.created_at).toISOString(),
      };
    } catch (err: any) {
      if (err.code === '23505') {
        throw new ConflictError('Ya existe un punto de ingreso con este código en la institución');
      }
      throw err;
    }
  }

  /**
   * Lista los puntos físicos de ingreso disponibles en la escuela.
   */
  async listGatePoints(actorId: string, schoolId: string): Promise<GatePointSummary[]> {
    await this.assertAdmin(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT * FROM app.gate_points WHERE school_id = $1 AND active = TRUE ORDER BY code ASC`,
      [schoolId]
    );

    return res.rows.map(r => ({
      id: r.id,
      schoolId: r.school_id,
      code: r.code,
      name: r.name,
      active: r.active,
      version: r.version,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  /**
   * Registra una exención escolar para un estudiante en un rango de fechas (RF-GAT-01).
   */
  async createExemption(
    actorId: string,
    schoolId: string,
    input: CreateExemptionInput
  ): Promise<ExemptionSummary> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.reason || input.reason.trim().length === 0) {
      throw new ValidationError('El motivo de la exención es obligatorio');
    }
    if (input.startDate > input.endDate) {
      throw new ValidationError('La fecha inicial no puede ser posterior a la fecha final');
    }

    const stuRes = await this.pool.query(
      `SELECT id FROM app.students WHERE id = $1 AND school_id = $2`,
      [input.studentId, schoolId]
    );
    if (stuRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    const res = await this.pool.query(
      `INSERT INTO app.exemptions (
         school_id, student_id, context, start_date, end_date, reason, status, approved_by, version
       ) VALUES ($1, $2, $3, $4, $5, $6, 'APPROVED', $7, 1)
       RETURNING *`,
      [
        schoolId,
        input.studentId,
        input.context,
        input.startDate,
        input.endDate,
        input.reason.trim(),
        actorId,
      ]
    );

    const r = res.rows[0];
    return {
      id: r.id,
      schoolId: r.school_id,
      studentId: r.student_id,
      context: r.context,
      startDate: r.start_date.toISOString ? r.start_date.toISOString().split('T')[0] : r.start_date,
      endDate: r.end_date.toISOString ? r.end_date.toISOString().split('T')[0] : r.end_date,
      reason: r.reason,
      status: r.status,
      version: r.version,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  /**
   * Abre la jornada de puerta para un turno escolar en una fecha lectiva (RF-GAT-01).
   * Genera el snapshot inmutable del padrón esperado y aplica exenciones.
   */
  async createGateDay(
    actorId: string,
    schoolId: string,
    input: CreateGateDayInput
  ): Promise<GateDaySummary> {
    await this.assertAdmin(actorId, schoolId);

    // 1. Validar existencia del turno en la escuela
    const shiftRes = await this.pool.query(
      `SELECT id, name, code FROM app.shifts WHERE id = $1 AND school_id = $2`,
      [input.shiftId, schoolId]
    );
    if (shiftRes.rows.length === 0) {
      throw new NotFoundError('Turno escolar no encontrado en la institución');
    }

    // 2. Validar que la fecha corresponda a un día lectivo en el calendario institucional
    const yearRes = await this.pool.query(
      `SELECT id FROM app.academic_years 
       WHERE school_id = $1 AND start_date <= $2 AND end_date >= $2 AND status = 'OPEN'`,
      [schoolId, input.schoolDay]
    );

    if (yearRes.rows.length === 0) {
      throw new ValidationError('No existe un año escolar abierto para esta fecha');
    }

    const academicYearId = yearRes.rows[0].id;

    const calendar = await this.structureService.getCalendar(actorId, schoolId, {
      academicYearId,
      startDate: input.schoolDay,
      endDate: input.schoolDay,
    });

    if (calendar.days.length === 0 || !calendar.days[0].isSchoolDay) {
      throw new ValidationError(
        'No se puede abrir jornada de puerta en un día no lectivo según el calendario escolar'
      );
    }

    // 3. Validar unicidad: no permitir duplicados de la misma jornada (colegio, fecha, turno)
    const existingDayRes = await this.pool.query(
      `SELECT id, state FROM app.gate_days 
       WHERE school_id = $1 AND school_day = $2 AND shift_id = $3`,
      [schoolId, input.schoolDay, input.shiftId]
    );

    if (existingDayRes.rows.length > 0) {
      throw new ConflictError('Ya existe una jornada de puerta para este turno y fecha');
    }

    // 4. Resolver horario efectivo de puerta para este turno y fecha
    let scheduleVersionId: string | null = null;
    const schedRes = await this.pool.query(
      `SELECT id FROM app.schedules 
       WHERE school_id = $1 
         AND context = 'GATE' 
         AND scope_type = 'SHIFT' 
         AND scope_id = $2
         AND effective_from <= $3
         AND (effective_to IS NULL OR effective_to >= $3)
         AND status = 'ACTIVE'
       ORDER BY effective_from DESC, version DESC
       LIMIT 1`,
      [schoolId, input.shiftId, input.schoolDay]
    );

    if (schedRes.rows.length > 0) {
      scheduleVersionId = schedRes.rows[0].id;
    }

    // 5. Obtener estudiantes matriculados activamente en este turno para la fecha
    const enrRes = await this.pool.query(
      `SELECT e.id as enrollment_id, e.student_id, e.section_id, e.valid_from, e.valid_to,
              sec.name as section_name, sec.code as section_code,
              g.name as grade_name, g.code as grade_code,
              l.name as level_name, l.code as level_code,
              stu.given_names, stu.family_names, stu.code as student_code
       FROM app.enrollments e
       JOIN app.sections sec ON sec.id = e.section_id
       JOIN app.grades g ON g.id = sec.grade_id
       JOIN app.levels l ON l.id = g.level_id
       JOIN app.students stu ON stu.id = e.student_id
       WHERE e.school_id = $1
         AND sec.shift_id = $2
         AND e.valid_from <= $3
         AND (e.valid_to IS NULL OR e.valid_to >= $3)
         AND e.status = 'ACTIVE'
         AND stu.status = 'ACTIVE'
       ORDER BY stu.family_names ASC, stu.given_names ASC`,
      [schoolId, input.shiftId, input.schoolDay]
    );

    if (enrRes.rows.length === 0) {
      throw new ValidationError('No hay estudiantes matriculados en este turno para iniciar la jornada');
    }

    const gateDayId = randomUUID();
    const now = this.clock.now();

    // 6. Persistir jornada y snapshot esperado en una transacción atómica
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO app.gate_days (
           id, school_id, school_day, shift_id, schedule_version_id, state, quality_status, opened_at, opened_by, version, created_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5, 'OPEN', 'NORMAL', $6, $7, 1, $6, $6)`,
        [
          gateDayId,
          schoolId,
          input.schoolDay,
          input.shiftId,
          scheduleVersionId,
          now,
          actorId,
        ]
      );

      let totalExempt = 0;

      for (const row of enrRes.rows) {
        // Verificar si el estudiante cuenta con una exención activa para esta fecha en GATE o ALL
        const exRes = await client.query(
          `SELECT reason FROM app.exemptions 
           WHERE school_id = $1 
             AND student_id = $2 
             AND context IN ('GATE', 'ALL') 
             AND start_date <= $3 
             AND end_date >= $3 
             AND status = 'APPROVED'
           LIMIT 1`,
          [schoolId, row.student_id, input.schoolDay]
        );

        const isExempt = exRes.rows.length > 0;
        const exemptionReason = isExempt ? exRes.rows[0].reason : null;
        if (isExempt) {
          totalExempt++;
        }

        const snapshot = {
          studentCode: row.student_code,
          givenNames: row.given_names,
          familyNames: row.family_names,
          sectionId: row.section_id,
          sectionName: row.section_name,
          sectionCode: row.section_code,
          gradeName: row.grade_name,
          gradeCode: row.grade_code,
          levelName: row.level_name,
          levelCode: row.level_code,
          enrollmentId: row.enrollment_id,
        };

        await client.query(
          `INSERT INTO app.gate_expected (
             gate_day_id, school_id, student_id, section_id, enrollment_snapshot, exempt, exemption_reason, created_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            gateDayId,
            schoolId,
            row.student_id,
            row.section_id,
            JSON.stringify(snapshot),
            isExempt,
            exemptionReason,
            now,
          ]
        );
      }

      // Auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'GATE_DAY_OPENED', 'GATE_DAY', $3, $4, 'Apertura de jornada diaria de puerta', $5, $6)`,
        [
          schoolId,
          actorId,
          gateDayId,
          randomUUID(),
          JSON.stringify({
            shiftId: input.shiftId,
            schoolDay: input.schoolDay,
            totalExpected: enrRes.rows.length,
            totalExempt,
          }),
          now,
        ]
      );

      await client.query('COMMIT');

      return {
        id: gateDayId,
        schoolId,
        schoolDay: input.schoolDay,
        shiftId: input.shiftId,
        scheduleVersionId,
        state: 'OPEN',
        qualityStatus: 'NORMAL',
        totalExpected: enrRes.rows.length,
        totalExempt,
        openedAt: now.toISOString(),
        closedAt: null,
        version: 1,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Obtiene una jornada de puerta con sus métricas consolidadas.
   */
  async getGateDay(
    actorId: string,
    schoolId: string,
    gateDayId: string
  ): Promise<GateDaySummary> {
    await this.assertAdmin(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT gd.*,
              (SELECT count(*) FROM app.gate_expected ge WHERE ge.gate_day_id = gd.id) as total_expected,
              (SELECT count(*) FROM app.gate_expected ge WHERE ge.gate_day_id = gd.id AND ge.exempt = TRUE) as total_exempt
       FROM app.gate_days gd
       WHERE gd.id = $1 AND gd.school_id = $2`,
      [gateDayId, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Jornada de puerta no encontrada');
    }

    const r = res.rows[0];
    return {
      id: r.id,
      schoolId: r.school_id,
      schoolDay: r.school_day.toISOString ? r.school_day.toISOString().split('T')[0] : r.school_day,
      shiftId: r.shift_id,
      scheduleVersionId: r.schedule_version_id || null,
      state: r.state,
      qualityStatus: r.quality_status,
      totalExpected: Number(r.total_expected),
      totalExempt: Number(r.total_exempt),
      openedAt: new Date(r.opened_at).toISOString(),
      closedAt: r.closed_at ? new Date(r.closed_at).toISOString() : null,
      version: Number(r.version),
    };
  }

  /**
   * Lista las jornadas de puerta según filtros opcionales.
   */
  async listGateDays(
    actorId: string,
    schoolId: string,
    filter?: { schoolDay?: string; shiftId?: string }
  ): Promise<GateDaySummary[]> {
    await this.assertAdmin(actorId, schoolId);

    const params: any[] = [schoolId];
    let where = 'WHERE gd.school_id = $1';

    if (filter?.schoolDay) {
      params.push(filter.schoolDay);
      where += ` AND gd.school_day = $${params.length}`;
    }
    if (filter?.shiftId) {
      params.push(filter.shiftId);
      where += ` AND gd.shift_id = $${params.length}`;
    }

    const res = await this.pool.query(
      `SELECT gd.*,
              (SELECT count(*) FROM app.gate_expected ge WHERE ge.gate_day_id = gd.id) as total_expected,
              (SELECT count(*) FROM app.gate_expected ge WHERE ge.gate_day_id = gd.id AND ge.exempt = TRUE) as total_exempt
       FROM app.gate_days gd
       ${where}
       ORDER BY gd.school_day DESC, gd.created_at DESC`,
      params
    );

    return res.rows.map(r => ({
      id: r.id,
      schoolId: r.school_id,
      schoolDay: r.school_day.toISOString ? r.school_day.toISOString().split('T')[0] : r.school_day,
      shiftId: r.shift_id,
      scheduleVersionId: r.schedule_version_id || null,
      state: r.state,
      qualityStatus: r.quality_status,
      totalExpected: Number(r.total_expected),
      totalExempt: Number(r.total_exempt),
      openedAt: new Date(r.opened_at).toISOString(),
      closedAt: r.closed_at ? new Date(r.closed_at).toISOString() : null,
      version: Number(r.version),
    }));
  }

  /**
   * Obtiene el padrón de estudiantes esperados fijado en el snapshot inmutable.
   */
  async getGateExpectedRoster(
    actorId: string,
    schoolId: string,
    gateDayId: string
  ): Promise<GateExpectedStudent[]> {
    await this.assertAdmin(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT ge.* 
       FROM app.gate_expected ge
       JOIN app.gate_days gd ON gd.id = ge.gate_day_id
       WHERE ge.gate_day_id = $1 AND ge.school_id = $2
       ORDER BY ge.created_at ASC`,
      [gateDayId, schoolId]
    );

    return res.rows.map(r => ({
      id: r.id,
      gateDayId: r.gate_day_id,
      studentId: r.student_id,
      sectionId: r.section_id,
      exempt: r.exempt,
      exemptionReason: r.exemption_reason || null,
      enrollmentSnapshot: typeof r.enrollment_snapshot === 'string' 
        ? JSON.parse(r.enrollment_snapshot) 
        : r.enrollment_snapshot,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
}
