import { Pool } from 'pg';
import { randomUUID, createHash } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import { StructureService } from '../structure/structure_service.js';
import { StudentService } from '../students/student_service.js';
import { CredentialService } from '../credentials/credential_service.js';
import {
  QrPreviewInputSchema,
  QrPreviewInput,
  ManualPreviewInputSchema,
  ManualPreviewInput,
  ScanPreview,
  Ack,
} from '../contracts/dtos/index.js';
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

export interface CreateScanContextInput {
  gatePointId: string;
  gateDayId: string;
  cameraGranted: boolean;
  deviceInfo?: Record<string, any>;
}

export interface ScanContextSummary {
  id: string;
  schoolId: string;
  actorId: string;
  context: 'GATE' | 'CLASS';
  gatePointId: string;
  gatePointName: string;
  gateDayId: string;
  shiftName: string;
  schoolDay: string;
  deviceInfo: Record<string, any>;
  active: boolean;
  startedAt: string;
  endedAt: string | null;
}

export class GateService {
  private pool: Pool;
  private clock: Clock;
  private authService: AuthService;
  private structureService: StructureService;
  private studentService: StudentService;
  private credentialService: CredentialService;

  constructor(
    pool: Pool,
    clock: Clock,
    authService: AuthService,
    structureService: StructureService,
    studentService?: StudentService,
    credentialService?: CredentialService
  ) {
    this.pool = pool;
    this.clock = clock;
    this.authService = authService;
    this.structureService = structureService;
    this.studentService = studentService || new StudentService(pool, clock, authService);
    this.credentialService = credentialService || new CredentialService(pool, clock, authService);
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
   * Verifica que el actor tenga rol ADMIN o CONTROL_STAFF vigente en la escuela (o permiso gate.scan).
   */
  private async assertGateScanner(actorId: string, schoolId: string): Promise<void> {
    const today = this.clock.todaySchoolDay();
    const roleRes = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role IN ('ADMIN', 'CONTROL_STAFF')
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    if (roleRes.rows.length === 0) {
      // Verificar si tiene grant específico
      const grantRes = await this.pool.query(
        `SELECT 1 FROM app.scope_grants
         WHERE account_id = $1
           AND permission = 'gate.scan'
           AND valid_from <= $2
           AND (valid_to IS NULL OR valid_to >= $2)
           AND revoked_at IS NULL`,
        [actorId, today]
      );
      if (grantRes.rows.length === 0) {
        throw new ForbiddenError(
          'Acción restringida: el usuario no tiene permisos de operador de control de ingreso en esta institución'
        );
      }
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

  /**
   * Abre un contexto de escaneo autenticado con cámara, punto físico y turno (RF-GAT-02).
   * Cierra automáticamente cualquier contexto activo previo del mismo operador.
   */
  async createScanContext(
    actorId: string,
    schoolId: string,
    input: CreateScanContextInput
  ): Promise<ScanContextSummary> {
    await this.assertGateScanner(actorId, schoolId);

    // 1. Validar que la cámara haya sido autorizada (sin permiso no hay registro ni modo anónimo)
    if (!input.cameraGranted) {
      throw new ValidationError(
        'El permiso de acceso a la cámara es obligatorio para abrir el contexto de escaneo; no se permite modo anónimo'
      );
    }

    // 2. Validar punto físico de ingreso
    const ptRes = await this.pool.query(
      `SELECT id, name, code, active FROM app.gate_points WHERE id = $1 AND school_id = $2`,
      [input.gatePointId, schoolId]
    );
    if (ptRes.rows.length === 0) {
      throw new NotFoundError('Punto de ingreso no encontrado en la institución');
    }
    if (!ptRes.rows[0].active) {
      throw new ValidationError('El punto de ingreso seleccionado se encuentra inactivo');
    }
    const gatePoint = ptRes.rows[0];

    // 3. Validar jornada de puerta
    const gdRes = await this.pool.query(
      `SELECT gd.id, gd.school_day, gd.state, sh.name as shift_name
       FROM app.gate_days gd
       JOIN app.shifts sh ON sh.id = gd.shift_id
       WHERE gd.id = $1 AND gd.school_id = $2`,
      [input.gateDayId, schoolId]
    );
    if (gdRes.rows.length === 0) {
      throw new NotFoundError('Jornada de puerta no encontrada en la institución');
    }
    const gateDay = gdRes.rows[0];
    if (gateDay.state === 'CLOSED' || gateDay.state === 'CANCELLED') {
      throw new ConflictError(
        'No se puede abrir contexto de escaneo para una jornada de puerta que ya se encuentra cerrada'
      );
    }

    const now = this.clock.now();
    const scanContextId = randomUUID();
    const deviceInfo = input.deviceInfo || {};

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Cerrar cualquier contexto activo previo de este operador en la escuela
      await client.query(
        `UPDATE app.scan_contexts
         SET active = FALSE,
             ended_at = $1,
             updated_at = $1
         WHERE school_id = $2 AND actor_id = $3 AND active = TRUE`,
        [now, schoolId, actorId]
      );

      // Crear nuevo contexto activo
      await client.query(
        `INSERT INTO app.scan_contexts (
           id, school_id, actor_id, context, gate_day_id, gate_point_id, device_info, active, started_at, last_activity_at, created_at, updated_at
         ) VALUES ($1, $2, $3, 'GATE', $4, $5, $6, TRUE, $7, $7, $7, $7)`,
        [
          scanContextId,
          schoolId,
          actorId,
          input.gateDayId,
          input.gatePointId,
          JSON.stringify(deviceInfo),
          now,
        ]
      );

      await client.query('COMMIT');

      const schoolDayStr = gateDay.school_day.toISOString
        ? gateDay.school_day.toISOString().split('T')[0]
        : String(gateDay.school_day).slice(0, 10);

      return {
        id: scanContextId,
        schoolId,
        actorId,
        context: 'GATE',
        gatePointId: input.gatePointId,
        gatePointName: gatePoint.name,
        gateDayId: input.gateDayId,
        shiftName: gateDay.shift_name,
        schoolDay: schoolDayStr,
        deviceInfo,
        active: true,
        startedAt: now.toISOString(),
        endedAt: null,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Finaliza ordenadamente un contexto de escaneo activo (RF-GAT-02).
   */
  async endScanContext(
    actorId: string,
    schoolId: string,
    contextId: string
  ): Promise<ScanContextSummary> {
    await this.assertGateScanner(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT sc.*, gp.name as gate_point_name, sh.name as shift_name, gd.school_day
       FROM app.scan_contexts sc
       LEFT JOIN app.gate_points gp ON gp.id = sc.gate_point_id
       LEFT JOIN app.gate_days gd ON gd.id = sc.gate_day_id
       LEFT JOIN app.shifts sh ON sh.id = gd.shift_id
       WHERE sc.id = $1 AND sc.school_id = $2`,
      [contextId, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Contexto de escaneo no encontrado');
    }

    const row = res.rows[0];
    const now = this.clock.now();

    await this.pool.query(
      `UPDATE app.scan_contexts
       SET active = FALSE,
           ended_at = $1,
           updated_at = $1
       WHERE id = $2`,
      [now, contextId]
    );

    const schoolDayStr = row.school_day
      ? (row.school_day.toISOString ? row.school_day.toISOString().split('T')[0] : String(row.school_day).slice(0, 10))
      : '';

    return {
      id: row.id,
      schoolId: row.school_id,
      actorId: row.actor_id,
      context: row.context,
      gatePointId: row.gate_point_id,
      gatePointName: row.gate_point_name || '',
      gateDayId: row.gate_day_id,
      shiftName: row.shift_name || '',
      schoolDay: schoolDayStr,
      deviceInfo: typeof row.device_info === 'string' ? JSON.parse(row.device_info) : row.device_info,
      active: false,
      startedAt: new Date(row.started_at).toISOString(),
      endedAt: now.toISOString(),
    };
  }

  /**
   * Obtiene el contexto de escaneo activo para un operador en la escuela.
   */
  async getActiveScanContext(
    actorId: string,
    schoolId: string
  ): Promise<ScanContextSummary | null> {
    await this.assertGateScanner(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT sc.*, gp.name as gate_point_name, sh.name as shift_name, gd.school_day
       FROM app.scan_contexts sc
       LEFT JOIN app.gate_points gp ON gp.id = sc.gate_point_id
       LEFT JOIN app.gate_days gd ON gd.id = sc.gate_day_id
       LEFT JOIN app.shifts sh ON sh.id = gd.shift_id
       WHERE sc.school_id = $1 AND sc.actor_id = $2 AND sc.active = TRUE
       ORDER BY sc.started_at DESC
       LIMIT 1`,
      [schoolId, actorId]
    );

    if (res.rows.length === 0) {
      return null;
    }

    const row = res.rows[0];
    const schoolDayStr = row.school_day
      ? (row.school_day.toISOString ? row.school_day.toISOString().split('T')[0] : String(row.school_day).slice(0, 10))
      : '';

    return {
      id: row.id,
      schoolId: row.school_id,
      actorId: row.actor_id,
      context: row.context,
      gatePointId: row.gate_point_id,
      gatePointName: row.gate_point_name || '',
      gateDayId: row.gate_day_id,
      shiftName: row.shift_name || '',
      schoolDay: schoolDayStr,
      deviceInfo: typeof row.device_info === 'string' ? JSON.parse(row.device_info) : row.device_info,
      active: true,
      startedAt: new Date(row.started_at).toISOString(),
      endedAt: row.ended_at ? new Date(row.ended_at).toISOString() : null,
    };
  }

  /**
   * Genera una vista previa temporal de escaneo (ScanPreview) a partir de un token QR (RF-GAT-03).
   * Congela la ficha mínima del estudiante durante 30s sin registrar aún ingreso en BD.
   * Valida vigencia de carnet, matrícula, turno y previene solapamiento con fichas pendientes.
   */
  async previewQr(
    actorId: string,
    schoolId: string,
    input: QrPreviewInput
  ): Promise<ScanPreview> {
    const validated = QrPreviewInputSchema.parse(input);
    await this.assertGateScanner(actorId, schoolId);

    // 1. Obtener y validar el contexto de escaneo y la jornada de puerta
    const ctxRes = await this.pool.query(
      `SELECT sc.*, gd.state as gate_day_state, gd.shift_id, gd.school_day, gd.schedule_version_id
       FROM app.scan_contexts sc
       JOIN app.gate_days gd ON gd.id = sc.gate_day_id
       WHERE sc.id = $1 AND sc.school_id = $2`,
      [validated.scanContextId, schoolId]
    );

    if (ctxRes.rows.length === 0) {
      throw new NotFoundError('Contexto de escaneo no encontrado');
    }

    const scanContext = ctxRes.rows[0];

    if (scanContext.actor_id !== actorId) {
      throw new ForbiddenError('El contexto de escaneo pertenece a otro operador');
    }

    if (!scanContext.active) {
      throw new ValidationError('El contexto de escaneo ya no se encuentra activo');
    }

    if (scanContext.gate_day_state !== 'OPEN') {
      throw new ConflictError(
        'La jornada escolar no se encuentra abierta para nuevos registros',
        'SESSION_CLOSED'
      );
    }

    const now = this.clock.now();

    // 2. Comprobación y expiración de fichas pendientes (TC-GAT-03-N)
    // Marcar como EXPIRED cualquier preview previo cuya ventana TTL haya caducado
    await this.pool.query(
      `UPDATE app.scan_previews
       SET state = 'EXPIRED',
           updated_at = $1
       WHERE scan_context_id = $2
         AND state = 'PENDING'
         AND expires_at <= $1`,
      [now, validated.scanContextId]
    );

    // Verificar si queda alguna ficha en estado PENDING aún no caducada
    const pendingRes = await this.pool.query(
      `SELECT id, student_id, expires_at 
       FROM app.scan_previews
       WHERE scan_context_id = $1 AND state = 'PENDING'`,
      [validated.scanContextId]
    );

    if (pendingRes.rows.length > 0) {
      throw new ConflictError(
        'Existe una ficha de vista previa pendiente de confirmación en este contexto',
        'PENDING_SCAN_PREVIEW'
      );
    }

    // 3. Resolución y validación del token QR
    const tokenHash = createHash('sha256').update(validated.token).digest('hex');
    const credRes = await this.pool.query(
      `SELECT id, student_id, school_id, status, version
       FROM app.student_qr_credentials
       WHERE token_hash = $1 AND school_id = $2`,
      [tokenHash, schoolId]
    );

    if (credRes.rows.length === 0) {
      throw new NotFoundError('Credencial QR no encontrada o desconocida');
    }

    const cred = credRes.rows[0];
    if (cred.status === 'REVOKED') {
      throw new ConflictError(
        'La credencial QR ha sido revocada y no es válida para el ingreso',
        'QR_REVOKED'
      );
    }

    if (cred.status !== 'ACTIVE') {
      throw new ConflictError(
        'La credencial QR no se encuentra activa',
        'QR_INVALID'
      );
    }

    // 4. Validar pertenencia del estudiante al turno escolar de esta jornada (WRONG_SHIFT)
    const expRes = await this.pool.query(
      `SELECT ge.student_id, ge.section_id, ge.exempt, ge.exemption_reason,
              stu.code as student_code, stu.given_names, stu.family_names,
              sec.name as section_name, g.name as grade_name
       FROM app.gate_expected ge
       JOIN app.students stu ON stu.id = ge.student_id
       JOIN app.sections sec ON sec.id = ge.section_id
       JOIN app.grades g ON g.id = sec.grade_id
       WHERE ge.gate_day_id = $1 AND ge.student_id = $2`,
      [scanContext.gate_day_id, cred.student_id]
    );

    if (expRes.rows.length === 0) {
      throw new ConflictError(
        'El estudiante no pertenece al turno o sección de esta jornada de puerta',
        'WRONG_SHIFT'
      );
    }

    const studentRow = expRes.rows[0];

    // 5. Obtener URL de foto firmada si el estudiante cuenta con foto activa
    let photoUrl: string | null = null;
    try {
      const signedPhoto = await this.studentService.getSignedPhotoUrl(
        actorId,
        schoolId,
        studentRow.student_id,
        { ttlSeconds: 60, isThumbnail: true }
      );
      photoUrl = signedPhoto.thumbnailUrl || signedPhoto.url;
    } catch {
      photoUrl = null;
    }

    // 6. Evaluación de puntualidad sugerida según horario versionado
    let suggestedPunctuality: 'ON_TIME' | 'LATE' | 'UNDETERMINED' = 'UNDETERMINED';
    let punctualityMode: 'AT_ARRIVAL' | 'ROLL_CALL' = 'AT_ARRIVAL';

    if (scanContext.schedule_version_id) {
      const schRes = await this.pool.query(
        `SELECT late_from, punctuality_mode FROM app.schedules WHERE id = $1`,
        [scanContext.schedule_version_id]
      );
      if (schRes.rows.length > 0) {
        punctualityMode = schRes.rows[0].punctuality_mode;
        const lateFrom = String(schRes.rows[0].late_from);
        const localTimeStr = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'America/Lima',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);

        if (localTimeStr < lateFrom) {
          suggestedPunctuality = 'ON_TIME';
        } else {
          suggestedPunctuality = 'LATE';
        }
      }
    }

    // 7. Persistir preview con TTL estricto de 30 segundos
    const previewId = randomUUID();
    const ttlSeconds = 30;
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    await this.pool.query(
      `INSERT INTO app.scan_previews (
         id, school_id, scan_context_id, context, target_id,
         student_id, credential_id, credential_version, method,
         observed_at, expires_at, punctuality_mode, suggested_punctuality,
         state, version, created_at, updated_at
       ) VALUES (
         $1, $2, $3, 'GATE', $4,
         $5, $6, $7, 'QR',
         $8, $9, $10, $11,
         'PENDING', 1, $8, $8
       )`,
      [
        previewId,
        schoolId,
        validated.scanContextId,
        scanContext.gate_day_id,
        studentRow.student_id,
        cred.id,
        cred.version,
        now,
        expiresAt,
        punctualityMode,
        suggestedPunctuality,
      ]
    );

    return {
      id: previewId,
      context: 'GATE',
      targetId: scanContext.gate_day_id,
      student: {
        id: studentRow.student_id,
        code: studentRow.student_code,
        displayName: `${studentRow.family_names}, ${studentRow.given_names}`,
        sectionLabel: `${studentRow.grade_name} "${studentRow.section_name}"`,
        photoUrl,
      },
      observedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      punctualityMode,
      suggestedPunctuality,
      version: 1,
    };
  }

  /**
   * Cancela una vista previa de escaneo activa (RF-GAT-03, T-GAT-03).
   * Libera el contexto de escaneo para permitir nuevas lecturas.
   */
  async cancelPreview(
    actorId: string,
    schoolId: string,
    previewId: string
  ): Promise<Ack> {
    await this.assertGateScanner(actorId, schoolId);

    const prevRes = await this.pool.query(
      `SELECT sp.*, sc.actor_id as context_actor_id
       FROM app.scan_previews sp
       JOIN app.scan_contexts sc ON sc.id = sp.scan_context_id
       WHERE sp.id = $1 AND sp.school_id = $2`,
      [previewId, schoolId]
    );

    if (prevRes.rows.length === 0) {
      throw new NotFoundError('Vista previa de escaneo no encontrada');
    }

    const preview = prevRes.rows[0];

    // Validar autorización del operador (debe ser el operador del contexto o un ADMIN)
    if (preview.context_actor_id !== actorId) {
      const today = this.clock.todaySchoolDay();
      const adminRes = await this.pool.query(
        `SELECT 1 FROM app.account_roles 
         WHERE account_id = $1 AND school_id = $2 AND role = 'ADMIN'
           AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)`,
        [actorId, schoolId, today]
      );
      if (adminRes.rows.length === 0) {
        throw new ForbiddenError('No tiene autorización para cancelar esta vista previa');
      }
    }

    if (preview.state === 'CONSUMED') {
      throw new ConflictError(
        'La vista previa ya ha sido confirmada y no puede cancelarse',
        'CONFLICT'
      );
    }

    if (preview.state === 'CANCELLED') {
      return {
        status: 'OK',
        resourceId: preview.id,
        version: Number(preview.version),
      };
    }

    const now = this.clock.now();
    const updateRes = await this.pool.query(
      `UPDATE app.scan_previews
       SET state = 'CANCELLED',
           version = version + 1,
           updated_at = $1
       WHERE id = $2
       RETURNING version`,
      [now, previewId]
    );

    return {
      status: 'OK',
      resourceId: preview.id,
      version: Number(updateRes.rows[0].version),
    };
  }

  /**
   * Obtiene los detalles de una vista previa de escaneo.
   */
  async getScanPreview(
    actorId: string,
    schoolId: string,
    previewId: string
  ): Promise<ScanPreview> {
    await this.assertGateScanner(actorId, schoolId);

    const prevRes = await this.pool.query(
      `SELECT sp.*, stu.code as student_code, stu.given_names, stu.family_names,
              sec.name as section_name, g.name as grade_name
       FROM app.scan_previews sp
       JOIN app.students stu ON stu.id = sp.student_id
       LEFT JOIN app.gate_expected ge ON ge.gate_day_id = sp.target_id AND ge.student_id = sp.student_id
       LEFT JOIN app.sections sec ON sec.id = ge.section_id
       LEFT JOIN app.grades g ON g.id = sec.grade_id
       WHERE sp.id = $1 AND sp.school_id = $2`,
      [previewId, schoolId]
    );

    if (prevRes.rows.length === 0) {
      throw new NotFoundError('Vista previa no encontrada');
    }

    const row = prevRes.rows[0];
    let photoUrl: string | null = null;
    try {
      const signedPhoto = await this.studentService.getSignedPhotoUrl(
        actorId,
        schoolId,
        row.student_id,
        { ttlSeconds: 60, isThumbnail: true }
      );
      photoUrl = signedPhoto.thumbnailUrl || signedPhoto.url;
    } catch {
      photoUrl = null;
    }

    return {
      id: row.id,
      context: row.context,
      targetId: row.target_id,
      student: {
        id: row.student_id,
        code: row.student_code,
        displayName: `${row.family_names}, ${row.given_names}`,
        sectionLabel: `${row.grade_name || ''} "${row.section_name || ''}"`.trim(),
        photoUrl,
      },
      observedAt: new Date(row.observed_at).toISOString(),
      expiresAt: new Date(row.expires_at).toISOString(),
      punctualityMode: row.punctuality_mode,
      suggestedPunctuality: row.suggested_punctuality,
      version: Number(row.version),
    };
  }
}

