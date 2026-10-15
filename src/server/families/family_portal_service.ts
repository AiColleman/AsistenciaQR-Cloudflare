import { randomUUID, randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import { getAppPool } from '../db/pool.js';
import { Clock, SystemClock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import {
  ForbiddenError,
  ValidationError,
  NotFoundError,
} from '../contracts/errors.js';
import { Student, StudentPage, StudentPageSchema } from '../contracts/dtos/student.js';
import { ClassSessionState } from '../contracts/dtos/classroom.js';
import {
  DailyHistory,
  DailyHistorySchema,
  PortalAttendanceRecord,
  GateMissingState,
  FamilySummary,
  FamilySummarySchema,
  FamilySummaryQuery,
  FamilySummaryQuerySchema,
  FamilyCalendar,
  FamilyCalendarSchema,
  FamilyCalendarQuery,
  FamilyCalendarQuerySchema,
  FamilyCalendarDay,
  CalendarGateState,
  CalendarClassroomState,
  DEFAULT_CALENDAR_LEGEND,
  FamilyHistoryQuery,
  FamilyHistoryQuerySchema,
  FamilyHistoryItem,
  FamilyHistoryPage,
  CreateExportInput,
  CreateExportInputSchema,
  ExportReceipt,
  DownloadExportResult,
} from '../contracts/dtos/portal.js';

export class FamilyPortalService {
  private readonly pool: Pool;
  private readonly clock: Clock;
  private readonly authService?: AuthService;

  constructor(pool?: Pool, clock?: Clock, authService?: AuthService) {
    this.pool = pool ?? getAppPool();
    this.clock = clock ?? new SystemClock();
    this.authService = authService;
  }

  /**
   * Verifica la existencia y estado activo de la cuenta del actor.
   */
  private async assertActiveAccount(actorId: string): Promise<void> {
    const res = await this.pool.query(
      `SELECT id, active FROM app.accounts WHERE id = $1`,
      [actorId]
    );
    if (res.rows.length === 0 || !res.rows[0].active) {
      throw new ForbiddenError('Acceso denegado: cuenta inexistente o inactiva');
    }
  }

  /**
   * Obtiene los roles activos del actor en la institución para la fecha escolar indicada.
   */
  private async getActiveRoles(actorId: string, schoolId: string, schoolDay: string): Promise<string[]> {
    const res = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, schoolDay]
    );
    return res.rows.map((r: { role: string }) => r.role);
  }

  /**
   * Lista los estudiantes vinculados al apoderado autenticado (RF-POR-01).
   * - Solo apoderados vigentes o administradores pueden acceder.
   * - Retorna únicamente estudiantes con vínculo familiar activo en la institución.
   */
  async listFamilyStudents(
    actorId: string,
    schoolId: string,
    query?: { cursor?: string; limit?: number }
  ): Promise<StudentPage> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();
    const roles = await this.getActiveRoles(actorId, schoolId, today);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso restringido: requiere rol de apoderado institucional o administrador');
    }

    const limit = Math.min(Math.max(query?.limit ?? 50, 1), 100);
    let offset = 0;
    if (query?.cursor) {
      try {
        const decoded = Buffer.from(query.cursor, 'base64').toString('utf8');
        const parsedOffset = parseInt(decoded, 10);
        if (!isNaN(parsedOffset) && parsedOffset >= 0) {
          offset = parsedOffset;
        }
      } catch {
        // En caso de cursor inválido, inicia en offset 0
      }
    }

    let studentsQuery: string;
    let params: any[];

    if (isGuardian && !isAdmin) {
      // Localizar el registro del apoderado en la escuela
      const guardianRes = await this.pool.query(
        `SELECT id FROM app.guardians WHERE account_id = $1 AND school_id = $2 AND status = 'ACTIVE'`,
        [actorId, schoolId]
      );
      if (guardianRes.rows.length === 0) {
        return { items: [], nextCursor: null };
      }
      const guardianId = guardianRes.rows[0].id;

      studentsQuery = `
        SELECT s.id, s.school_id, s.code, s.given_names, s.family_names,
               s.document_type, s.document_number, s.status, s.version, s.created_at, s.updated_at
        FROM app.guardian_student_links l
        JOIN app.students s ON s.id = l.student_id
        WHERE l.guardian_id = $1
          AND l.school_id = $2
          AND l.status = 'ACTIVE'
          AND l.valid_from <= $3
          AND (l.valid_to IS NULL OR l.valid_to >= $3)
          AND s.status = 'ACTIVE'
        ORDER BY s.family_names ASC, s.given_names ASC
        LIMIT $4 OFFSET $5
      `;
      params = [guardianId, schoolId, today, limit + 1, offset];
    } else {
      // ADMIN: consulta institucional
      studentsQuery = `
        SELECT s.id, s.school_id, s.code, s.given_names, s.family_names,
               s.document_type, s.document_number, s.status, s.version, s.created_at, s.updated_at
        FROM app.students s
        WHERE s.school_id = $1 AND s.status = 'ACTIVE'
        ORDER BY s.family_names ASC, s.given_names ASC
        LIMIT $2 OFFSET $3
      `;
      params = [schoolId, limit + 1, offset];
    }

    const res = await this.pool.query(studentsQuery, params);
    const hasMore = res.rows.length > limit;
    const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
    const nextCursor = hasMore
      ? Buffer.from(String(offset + limit), 'utf8').toString('base64')
      : null;

    const items: Student[] = rows.map((r: any) => ({
      id: r.id,
      schoolId: r.school_id,
      code: r.code,
      givenNames: r.given_names,
      familyNames: r.family_names,
      documentType: r.document_type || null,
      documentNumber: r.document_number || null,
      status: r.status,
      version: Number(r.version),
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    }));

    return {
      items,
      nextCursor,
    };
  }

  /**
   * Consulta el estado de asistencia de hoy para un hijo vinculado (RF-POR-01).
   * - Autorización por objeto (CURRENT_GUARDIAN_LINK): rechaza con ForbiddenError si no hay vínculo activo vigente.
   * - Reporta de forma independiente control de puerta y control de aula.
   * - Invariante normativo: una sesión inconclusa nunca se reporta como falta definitiva al apoderado.
   */
  async getFamilyToday(
    actorId: string,
    schoolId: string,
    studentId: string
  ): Promise<DailyHistory> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();
    const roles = await this.getActiveRoles(actorId, schoolId, today);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso restringido: requiere rol de apoderado institucional o administrador');
    }

    // 1. Verificación de autorización por objeto (CURRENT_GUARDIAN_LINK)
    if (isGuardian && !isAdmin) {
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, studentId, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'
        );
      }
    }

    // 2. Obtener datos del estudiante
    const studentRes = await this.pool.query(
      `SELECT id, code, given_names, family_names, status FROM app.students
       WHERE school_id = $1 AND id = $2`,
      [schoolId, studentId]
    );

    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    const student = studentRes.rows[0];
    const studentLabel = `${student.given_names} ${student.family_names}`;

    // 3. Obtener sección activa mediante matrícula
    const enrollmentRes = await this.pool.query(
      `SELECT en.section_id, sec.name as section_name
       FROM app.enrollments en
       JOIN app.sections sec ON sec.id = en.section_id
       WHERE en.school_id = $1 AND en.student_id = $2 AND en.status = 'ACTIVE'
       ORDER BY en.valid_from DESC
       LIMIT 1`,
      [schoolId, studentId]
    );

    const sectionName = enrollmentRes.rows.length > 0 ? enrollmentRes.rows[0].section_name : 'Sin sección';
    const sectionId = enrollmentRes.rows.length > 0 ? enrollmentRes.rows[0].section_id : null;

    // 4. Determinar si hoy es día lectivo (año escolar activo o sesión programada)
    const ayCheck = await this.pool.query(
      `SELECT 1 FROM app.academic_years
       WHERE school_id = $1 AND status = 'ACTIVE' AND start_date <= $2 AND end_date >= $2`,
      [schoolId, today]
    );
    const isSchoolDay = ayCheck.rows.length > 0;

    // 5. Control de Puerta
    let gate: PortalAttendanceRecord | null = null;
    let gateMissingState: GateMissingState | null = null;

    const gateRes = await this.pool.query(
      `SELECT ge.id, gd.school_day, ge.punctuality, ge.method, ge.observed_at, ge.recorded_at, ge.effective_arrival_at
       FROM app.gate_entries ge
       JOIN app.gate_days gd ON gd.id = ge.gate_day_id
       WHERE ge.school_id = $1 AND ge.student_id = $2 AND gd.school_day = $3 AND ge.status = 'ACTIVE'
       ORDER BY ge.observed_at ASC
       LIMIT 1`,
      [schoolId, studentId, today]
    );

    if (gateRes.rows.length > 0) {
      const gRow = gateRes.rows[0];
      const recTime = gRow.observed_at || gRow.recorded_at;
      gate = {
        id: gRow.id,
        context: 'GATE',
        studentId,
        schoolDay: today,
        state: 'ENTRY',
        punctuality: gRow.punctuality || 'UNDETERMINED',
        justification: 'NONE',
        recordedAt: recTime ? new Date(recTime).toISOString() : null,
      };
      gateMissingState = null;
    } else {
      gate = null;
      // Verificar si tiene exención formal en puerta
      const exCheck = await this.pool.query(
        `SELECT 1 FROM app.exemptions
         WHERE school_id = $1 AND student_id = $2 AND context IN ('GATE', 'ALL') AND status = 'APPROVED'
           AND start_date <= $3 AND end_date >= $3`,
        [schoolId, studentId, today]
      );

      if (exCheck.rows.length > 0) {
        gateMissingState = 'EXEMPT';
      } else {
        // En jornada en curso se reporta como PENDING para el apoderado
        gateMissingState = 'PENDING';
      }
    }

    // 6. Control de Aula
    let classroom: PortalAttendanceRecord | null = null;
    let classSessionState: ClassSessionState | null = null;

    if (sectionId) {
      const sessionRes = await this.pool.query(
        `SELECT id, state, quality_status
         FROM app.class_sessions
         WHERE school_id = $1 AND section_id = $2 AND school_day = $3
         ORDER BY created_at DESC
         LIMIT 1`,
        [schoolId, sectionId, today]
      );

      if (sessionRes.rows.length > 0) {
        const cSession = sessionRes.rows[0];
        classSessionState = cSession.state as ClassSessionState;

        const resultRes = await this.pool.query(
          `SELECT id, presence, punctuality, justification, recorded_at, method
           FROM app.class_results
           WHERE session_id = $1 AND student_id = $2 AND status = 'ACTIVE'
           LIMIT 1`,
          [cSession.id, studentId]
        );

        if (resultRes.rows.length > 0) {
          const rRow = resultRes.rows[0];

          // Invariante normativo: si la sesión está abierta/inconclusa y la presencia
          // es ausencia provisional del sistema, no reportar falta destructiva al apoderado
          if (cSession.state === 'OPEN' && rRow.presence === 'ABSENT' && rRow.method === 'SYSTEM_CLOSURE') {
            classroom = null;
          } else {
            classroom = {
              id: rRow.id,
              context: 'CLASS',
              studentId,
              schoolDay: today,
              state: rRow.presence,
              punctuality: rRow.punctuality || 'UNDETERMINED',
              justification: rRow.justification || 'NONE',
              recordedAt: rRow.recorded_at ? new Date(rRow.recorded_at).toISOString() : null,
            };
          }
        } else {
          classroom = null;
        }
      } else {
        classSessionState = 'PLANNED';
        classroom = null;
      }
    }

    return {
      studentId,
      studentLabel,
      schoolDay: today,
      sectionLabel: sectionName,
      isSchoolDay,
      gate,
      gateMissingState,
      classroom,
      classSessionState,
    };
  }

  /**
   * RF-POR-02: Resumen familiar acumulado con dos bloques independientes (puerta y aula).
   * Fórmulas exactas según docs/07:
   * - Aula: P (presentes), A (ausentes con desglose AJ/AU), X (exentos), Q (pendientes).
   *   Tasa asistencia concluidos: 100 * P / (P + A).
   *   Cobertura: 100 * (P + A) / (P + A + Q).
   * - Puerta: E (ingresos), N (sin ingreso en concluidos), X (exentos), Q (pendientes).
   *   Tasa ingresos: 100 * E / (E + N).
   * - Puntualidad: T (tardanzas), O (puntuales), U (indeterminados).
   *   Tasa tardanza: 100 * T / (T + O).
   */
  async getFamilySummary(
    actorId: string,
    schoolId: string,
    studentId: string,
    query?: FamilySummaryQuery
  ): Promise<FamilySummary> {
    const parsedQuery = FamilySummaryQuerySchema.safeParse(query ?? {});
    if (!parsedQuery.success) {
      throw new ValidationError(`Parámetros de consulta inválidos: ${parsedQuery.error.message}`);
    }
    const validatedQuery = parsedQuery.data;

    // 1. Autorización institucional y por objeto
    const accountRes = await this.pool.query(
      `SELECT a.id, a.active FROM app.accounts a WHERE a.id = $1`,
      [actorId]
    );
    if (accountRes.rows.length === 0 || !accountRes.rows[0].active) {
      throw new ForbiddenError('Acceso denegado: cuenta inexistente o inactiva');
    }

    const rolesRes = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    const roles = rolesRes.rows.map((r) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso denegado: rol no autorizado para portal familiar');
    }

    if (isGuardian && !isAdmin) {
      const today = this.clock.now().toISOString().substring(0, 10);
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, studentId, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'
        );
      }
    }

    // 2. Obtener datos del estudiante
    const studentRes = await this.pool.query(
      `SELECT id, code, given_names, family_names, status FROM app.students
       WHERE school_id = $1 AND id = $2`,
      [schoolId, studentId]
    );

    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    const student = studentRes.rows[0];
    const studentLabel = `${student.given_names} ${student.family_names}`;

    // 3. Matrícula y sección
    const enrollmentRes = await this.pool.query(
      `SELECT en.section_id, en.valid_from, sec.name as section_name, sec.shift_id
       FROM app.enrollments en
       JOIN app.sections sec ON sec.id = en.section_id
       WHERE en.school_id = $1 AND en.student_id = $2 AND en.status = 'ACTIVE'
       ORDER BY en.valid_from DESC
       LIMIT 1`,
      [schoolId, studentId]
    );

    const sectionName = enrollmentRes.rows.length > 0 ? enrollmentRes.rows[0].section_name : 'Sin sección';
    const sectionId = enrollmentRes.rows.length > 0 ? enrollmentRes.rows[0].section_id : null;
    const shiftId = enrollmentRes.rows.length > 0 ? enrollmentRes.rows[0].shift_id : null;
    const enrollmentStart = enrollmentRes.rows.length > 0 && enrollmentRes.rows[0].valid_from
      ? new Date(enrollmentRes.rows[0].valid_from).toISOString().substring(0, 10)
      : '2026-03-01';

    const todayStr = this.clock.now().toISOString().substring(0, 10);
    const startDate = validatedQuery.startDate || enrollmentStart;
    const endDate = validatedQuery.endDate || todayStr;

    // 4. Bloque Aula
    let crPresent = 0;
    let crAbsentJustified = 0;
    let crAbsentUnjustified = 0;
    let crExempt = 0;
    let crPending = 0;
    let crOnTime = 0;
    let crLate = 0;
    let crUndetermined = 0;

    if (sectionId) {
      const sessionsRes = await this.pool.query(
        `SELECT cs.id, cs.school_day, cs.state, cs.quality_status,
                r.id as result_id, r.presence, r.punctuality, r.justification,
                roster.exempt as roster_exempt,
                ex.id as formal_exemption_id
         FROM app.class_sessions cs
         LEFT JOIN app.class_roster roster ON roster.session_id = cs.id AND roster.student_id = $2
         LEFT JOIN app.class_results r ON r.session_id = cs.id AND r.student_id = $2 AND r.status = 'ACTIVE'
         LEFT JOIN app.exemptions ex ON ex.school_id = $1 AND ex.student_id = $2
               AND ex.context IN ('CLASS', 'ALL') AND ex.status = 'APPROVED'
               AND ex.start_date <= cs.school_day AND ex.end_date >= cs.school_day
         WHERE cs.school_id = $1
           AND cs.section_id = $3
           AND cs.school_day >= $4
           AND cs.school_day <= $5
         ORDER BY cs.school_day ASC`,
        [schoolId, studentId, sectionId, startDate, endDate]
      );

      for (const row of sessionsRes.rows) {
        const isExempt = !!row.formal_exemption_id || row.roster_exempt === true || row.presence === 'EXEMPT';

        if (row.state === 'CLOSED') {
          if (isExempt) {
            crExempt++;
          } else if (row.presence === 'PRESENT') {
            crPresent++;
            if (row.punctuality === 'ON_TIME') crOnTime++;
            else if (row.punctuality === 'LATE') crLate++;
            else crUndetermined++;
          } else if (row.presence === 'ABSENT') {
            if (row.justification === 'JUSTIFIED') {
              crAbsentJustified++;
            } else {
              crAbsentUnjustified++;
            }
          } else {
            // Sin resultado en sesión cerrada y no exento -> falta injustificada
            crAbsentUnjustified++;
          }
        } else {
          // Sesión no cerrada (PLANNED, OPEN, CLOSING)
          crPending++;
        }
      }
    }

    const crAbsent = crAbsentJustified + crAbsentUnjustified;
    const crEvaluated = crPresent + crAbsent;
    const crAttendanceRate = crEvaluated > 0
      ? Math.round((100 * crPresent / crEvaluated) * 100) / 100
      : null;
    const crCoverageRate = (crEvaluated + crPending) > 0
      ? Math.round((100 * crEvaluated / (crEvaluated + crPending)) * 100) / 100
      : null;
    const crLateRate = (crLate + crOnTime) > 0
      ? Math.round((100 * crLate / (crLate + crOnTime)) * 100) / 100
      : null;

    // 5. Bloque Puerta
    let gtEntries = 0;
    let gtNoEntry = 0;
    let gtExempt = 0;
    let gtPending = 0;
    let gtOnTime = 0;
    let gtLate = 0;
    let gtUndetermined = 0;

    if (shiftId) {
      const gateDaysRes = await this.pool.query(
        `SELECT gd.id, gd.school_day, gd.state,
                ge.id as entry_id, ge.punctuality,
                ex.id as formal_exemption_id
         FROM app.gate_days gd
         LEFT JOIN LATERAL (
           SELECT ge.id, ge.punctuality
           FROM app.gate_entries ge
           WHERE ge.gate_day_id = gd.id AND ge.student_id = $2 AND ge.status = 'ACTIVE'
           ORDER BY ge.observed_at ASC
           LIMIT 1
         ) ge ON TRUE
         LEFT JOIN app.exemptions ex ON ex.school_id = $1 AND ex.student_id = $2
               AND ex.context IN ('GATE', 'ALL') AND ex.status = 'APPROVED'
               AND ex.start_date <= gd.school_day AND ex.end_date >= gd.school_day
         WHERE gd.school_id = $1
           AND gd.shift_id = $3
           AND gd.school_day >= $4
           AND gd.school_day <= $5
         ORDER BY gd.school_day ASC`,
        [schoolId, studentId, shiftId, startDate, endDate]
      );

      for (const row of gateDaysRes.rows) {
        const isExempt = !!row.formal_exemption_id;
        if (isExempt) {
          gtExempt++;
        } else if (row.entry_id) {
          gtEntries++;
          if (row.punctuality === 'ON_TIME') gtOnTime++;
          else if (row.punctuality === 'LATE') gtLate++;
          else gtUndetermined++;
        } else {
          if (row.state === 'CLOSED') {
            gtNoEntry++;
          } else {
            gtPending++;
          }
        }
      }
    }

    const gtEvaluated = gtEntries + gtNoEntry;
    const gtEntryRate = gtEvaluated > 0
      ? Math.round((100 * gtEntries / gtEvaluated) * 100) / 100
      : null;
    const gtLateRate = (gtLate + gtOnTime) > 0
      ? Math.round((100 * gtLate / (gtLate + gtOnTime)) * 100) / 100
      : null;

    return {
      studentId,
      studentLabel,
      sectionLabel: sectionName,
      startDate,
      endDate,
      classroom: {
        totalEvaluatedSessions: crEvaluated,
        present: crPresent,
        absent: crAbsent,
        absentJustified: crAbsentJustified,
        absentUnjustified: crAbsentUnjustified,
        exempt: crExempt,
        pending: crPending,
        attendanceRate: crAttendanceRate,
        coverageRate: crCoverageRate,
        punctuality: {
          onTime: crOnTime,
          late: crLate,
          undetermined: crUndetermined,
          lateRate: crLateRate,
        },
      },
      gate: {
        totalEvaluatedDays: gtEvaluated,
        entries: gtEntries,
        noEntry: gtNoEntry,
        exempt: gtExempt,
        pending: gtPending,
        entryRate: gtEntryRate,
        punctuality: {
          onTime: gtOnTime,
          late: gtLate,
          undetermined: gtUndetermined,
          lateRate: gtLateRate,
        },
      },
      computedAt: this.clock.now().toISOString(),
    };
  }

  /**
   * Obtiene el calendario escolar familiar con los dos controles independientes (puerta y aula)
   * por fecha, leyenda accesible y desglose veraz sin deducir ausencias ante datos faltantes (RF-POR-03).
   */
  async getFamilyCalendar(
    actorId: string,
    schoolId: string,
    studentId: string,
    query?: FamilyCalendarQuery
  ): Promise<FamilyCalendar> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();

    const rolesRes = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    const roles = rolesRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso denegado: rol no autorizado para portal familiar');
    }

    // 1. Obtener datos del estudiante
    const studentRes = await this.pool.query(
      `SELECT id, given_names, family_names, code
       FROM app.students
       WHERE id = $1 AND school_id = $2`,
      [studentId, schoolId]
    );

    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado');
    }
    const student = studentRes.rows[0];
    const studentLabel = `${student.given_names} ${student.family_names}`;

    // 2. Verificación de autorización por objeto (CURRENT_GUARDIAN_LINK)
    if (isGuardian && !isAdmin) {
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, studentId, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'
        );
      }
    }

    // 2. Resolver fechas del calendario
    let startDate: string;
    let endDate: string;

    if (query?.month) {
      const match = query.month.match(/^(\d{4})-(\d{2})$/);
      if (!match) {
        throw new ValidationError('Formato de mes debe ser YYYY-MM');
      }
      const y = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      startDate = `${query.month}-01`;
      endDate = `${query.month}-${String(lastDay).padStart(2, '0')}`;
    } else if (query?.startDate && query?.endDate) {
      if (query.startDate > query.endDate) {
        throw new ValidationError('startDate no puede ser posterior a endDate');
      }
      startDate = query.startDate;
      endDate = query.endDate;
    } else {
      // Default al mes escolar actual de 'today'
      const match = today.match(/^(\d{4})-(\d{2})/);
      const yearMonth = match ? match[0] : '2026-03';
      const y = parseInt(yearMonth.slice(0, 4), 10);
      const m = parseInt(yearMonth.slice(5, 7), 10);
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      startDate = `${yearMonth}-01`;
      endDate = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
    }

    // 3. Matrícula activa del estudiante
    const enrollmentRes = await this.pool.query(
      `SELECT e.id, e.section_id, e.academic_year_id, e.valid_from, e.valid_to,
              sec.name as section_name, sec.shift_id
       FROM app.enrollments e
       JOIN app.sections sec ON sec.id = e.section_id
       WHERE e.school_id = $1 AND e.student_id = $2 AND e.status = 'ACTIVE'
       ORDER BY e.valid_from DESC
       LIMIT 1`,
      [schoolId, studentId]
    );

    let sectionName = 'Sin sección';
    let sectionId: string | null = null;
    let shiftId: string | null = null;
    let academicYearId: string | null = null;
    let enrollmentValidFrom = '1970-01-01';
    let enrollmentValidTo = '9999-12-31';

    if (enrollmentRes.rows.length > 0) {
      const enr = enrollmentRes.rows[0];
      sectionId = enr.section_id;
      shiftId = enr.shift_id;
      academicYearId = enr.academic_year_id;
      sectionName = enr.section_name;
      enrollmentValidFrom = enr.valid_from instanceof Date
        ? enr.valid_from.toISOString().slice(0, 10)
        : String(enr.valid_from);
      if (enr.valid_to) {
        enrollmentValidTo = enr.valid_to instanceof Date
          ? enr.valid_to.toISOString().slice(0, 10)
          : String(enr.valid_to);
      }
    }

    // 4. Consultar días base del calendario y overrides
    const calDaysMap = new Map<string, { isSchoolDay: boolean; dayType: string; description: string | null }>();
    if (academicYearId) {
      const calDaysRes = await this.pool.query(
        `SELECT date, is_school_day, day_type, description
         FROM app.calendar_days
         WHERE school_id = $1 AND academic_year_id = $2 AND date >= $3 AND date <= $4`,
        [schoolId, academicYearId, startDate, endDate]
      );
      for (const row of calDaysRes.rows) {
        const dStr = row.date instanceof Date ? row.date.toISOString().slice(0, 10) : String(row.date);
        calDaysMap.set(dStr, {
          isSchoolDay: row.is_school_day,
          dayType: row.day_type,
          description: row.description,
        });
      }
    }

    // Overrides de calendario (suspensiones, feriados extraordinarios)
    const overridesMap = new Map<string, { isSchoolDay: boolean; kind: string; reason: string }>();
    const overridesRes = await this.pool.query(
      `SELECT start_date, end_date, is_school_day, kind, reason, precedence
       FROM app.calendar_overrides
       WHERE school_id = $1 AND status = 'ACTIVE'
         AND start_date <= $3 AND end_date >= $2
       ORDER BY precedence DESC`,
      [schoolId, startDate, endDate]
    );
    for (const ov of overridesRes.rows) {
      const s = ov.start_date instanceof Date ? ov.start_date.toISOString().slice(0, 10) : String(ov.start_date);
      const e = ov.end_date instanceof Date ? ov.end_date.toISOString().slice(0, 10) : String(ov.end_date);
      let cur = new Date(`${s}T00:00:00Z`);
      const endD = new Date(`${e}T00:00:00Z`);
      while (cur <= endD) {
        const curStr = cur.toISOString().slice(0, 10);
        if (!overridesMap.has(curStr)) {
          overridesMap.set(curStr, {
            isSchoolDay: ov.is_school_day,
            kind: ov.kind,
            reason: ov.reason,
          });
        }
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    }

    // 5. Exenciones del estudiante en el rango
    const exemptionsRes = await this.pool.query(
      `SELECT start_date, end_date, context, reason
       FROM app.exemptions
       WHERE school_id = $1 AND student_id = $2 AND status = 'APPROVED'
         AND start_date <= $4 AND end_date >= $3`,
      [schoolId, studentId, startDate, endDate]
    );

    // 6. Consultar entradas de puerta en el rango
    const gateDaysRes = await this.pool.query(
      `SELECT gd.id, gd.school_day, gd.state,
              ge.punctuality, ge.observed_at
       FROM app.gate_days gd
       LEFT JOIN LATERAL (
         SELECT punctuality, observed_at
         FROM app.gate_entries
         WHERE gate_day_id = gd.id AND student_id = $2 AND status = 'ACTIVE'
         ORDER BY observed_at ASC
         LIMIT 1
       ) ge ON TRUE
       WHERE gd.school_id = $1 AND gd.school_day >= $3 AND gd.school_day <= $4
         ${shiftId ? 'AND gd.shift_id = $5' : ''}`,
      shiftId ? [schoolId, studentId, startDate, endDate, shiftId] : [schoolId, studentId, startDate, endDate]
    );
    const gateDayMap = new Map<string, { state: string; punctuality: string | null; observedAt: string | null; hasEntry: boolean }>();
    for (const row of gateDaysRes.rows) {
      const dStr = row.school_day instanceof Date ? row.school_day.toISOString().slice(0, 10) : String(row.school_day);
      gateDayMap.set(dStr, {
        state: row.state,
        punctuality: row.punctuality ?? null,
        observedAt: row.observed_at ? (row.observed_at instanceof Date ? row.observed_at.toISOString() : String(row.observed_at)) : null,
        hasEntry: !!row.observed_at,
      });
    }

    // 7. Consultar sesiones y resultados de aula en el rango
    const classSessionsRes = await this.pool.query(
      `SELECT cs.id, cs.school_day, cs.state as session_state, cs.quality_status,
              cr.presence, cr.punctuality, cr.justification, cr.recorded_at
       FROM app.class_sessions cs
       LEFT JOIN app.class_results cr ON cr.session_id = cs.id AND cr.student_id = $2 AND cr.status = 'ACTIVE'
       WHERE cs.school_id = $1 AND cs.school_day >= $3 AND cs.school_day <= $4
         ${sectionId ? 'AND cs.section_id = $5' : ''}`,
      sectionId ? [schoolId, studentId, startDate, endDate, sectionId] : [schoolId, studentId, startDate, endDate]
    );
    const classSessionMap = new Map<string, {
      sessionState: string;
      qualityStatus: string;
      presence: string | null;
      punctuality: string | null;
      justification: string | null;
      recordedAt: string | null;
    }>();
    for (const row of classSessionsRes.rows) {
      const dStr = row.school_day instanceof Date ? row.school_day.toISOString().slice(0, 10) : String(row.school_day);
      classSessionMap.set(dStr, {
        sessionState: row.session_state,
        qualityStatus: row.quality_status,
        presence: row.presence ?? null,
        punctuality: row.punctuality ?? null,
        justification: row.justification ?? null,
        recordedAt: row.recorded_at ? (row.recorded_at instanceof Date ? row.recorded_at.toISOString() : String(row.recorded_at)) : null,
      });
    }

    // 8. Construir cada día del calendario
    const days: FamilyCalendarDay[] = [];
    let curDate = new Date(`${startDate}T00:00:00Z`);
    const endDateObj = new Date(`${endDate}T00:00:00Z`);

    while (curDate <= endDateObj) {
      const dateStr = curDate.toISOString().slice(0, 10);
      const jsDay = curDate.getUTCDay(); // 0=Sunday, 1=Monday... 6=Saturday
      const dayOfWeek = jsDay === 0 ? 7 : jsDay;
      const isFuture = dateStr > today;

      // Determinar si está matriculado en esta fecha
      const isEnrolled = dateStr >= enrollmentValidFrom && dateStr <= enrollmentValidTo;

      // Determinar si es día lectivo por calendario / overrides / fin de semana
      let isSchoolDay = dayOfWeek >= 1 && dayOfWeek <= 5;
      let dayType: 'REGULAR' | 'WEEKEND' | 'HOLIDAY' | 'RECESS' | 'SUSPENSION' | 'NOT_ENROLLED' =
        dayOfWeek === 6 || dayOfWeek === 7 ? 'WEEKEND' : 'REGULAR';
      let dayTypeLabel = dayOfWeek === 6 || dayOfWeek === 7 ? 'Fin de semana' : 'Día lectivo';

      if (!isEnrolled) {
        isSchoolDay = false;
        dayType = 'NOT_ENROLLED';
        dayTypeLabel = 'Antes de matrícula escolar';
      } else if (overridesMap.has(dateStr)) {
        const ov = overridesMap.get(dateStr)!;
        isSchoolDay = ov.isSchoolDay;
        dayType = ov.kind === 'SUSPENSION' ? 'SUSPENSION' : (ov.kind === 'HOLIDAY' ? 'HOLIDAY' : 'RECESS');
        dayTypeLabel = ov.reason || 'Excepción de calendario';
      } else if (calDaysMap.has(dateStr)) {
        const cd = calDaysMap.get(dateStr)!;
        isSchoolDay = cd.isSchoolDay;
        dayType = cd.dayType as any;
        dayTypeLabel = cd.description || (cd.isSchoolDay ? 'Día lectivo' : 'Día no lectivo');
      }

      // Exenciones para este día
      const exForDay = exemptionsRes.rows.filter((ex: any) => {
        const s = ex.start_date instanceof Date ? ex.start_date.toISOString().slice(0, 10) : String(ex.start_date);
        const e = ex.end_date instanceof Date ? ex.end_date.toISOString().slice(0, 10) : String(ex.end_date);
        return dateStr >= s && dateStr <= e;
      });
      const hasGateExemption = exForDay.some((ex: any) => ex.context === 'GATE' || ex.context === 'ALL');
      const hasClassExemption = exForDay.some((ex: any) => ex.context === 'CLASS' || ex.context === 'ALL');

      // Resolver indicador de Puerta
      let gateIndicator: {
        state: CalendarGateState;
        label: string;
        icon: string;
        punctuality?: 'ON_TIME' | 'LATE' | 'UNDETERMINED' | null;
        recordedAt?: string | null;
      };

      if (!isEnrolled) {
        gateIndicator = { state: 'NOT_APPLICABLE', label: 'Sin matrícula vigente', icon: 'minus-circle' };
      } else if (isFuture) {
        gateIndicator = { state: 'FUTURE', label: 'Fecha futura', icon: 'calendar' };
      } else if (!isSchoolDay) {
        gateIndicator = { state: 'NOT_APPLICABLE', label: dayTypeLabel, icon: 'calendar-off' };
      } else if (hasGateExemption) {
        gateIndicator = { state: 'EXEMPT', label: 'Exonerado de ingreso general', icon: 'shield-check' };
      } else {
        const gd = gateDayMap.get(dateStr);
        if (gd && gd.hasEntry) {
          const punct = (gd.punctuality || 'ON_TIME') as 'ON_TIME' | 'LATE' | 'UNDETERMINED';
          const label = punct === 'LATE' ? 'Ingreso tarde' : (punct === 'ON_TIME' ? 'Ingreso puntual' : 'Ingreso registrado');
          const icon = punct === 'LATE' ? 'clock-alert' : 'check-circle';
          gateIndicator = {
            state: 'ENTRY',
            label,
            icon,
            punctuality: punct,
            recordedAt: gd.observedAt,
          };
        } else if (gd && gd.state === 'CLOSED') {
          gateIndicator = { state: 'NO_ENTRY', label: 'Sin ingreso registrado', icon: 'x-circle' };
        } else if (gd && gd.state === 'REQUIRES_REVIEW') {
          gateIndicator = { state: 'REQUIRES_REVIEW', label: 'Puerta en revisión', icon: 'alert-triangle' };
        } else {
          // Jornada de puerta en curso (OPEN) o día sin consolidar
          gateIndicator = { state: 'PENDING', label: 'Ingreso pendiente o jornada en curso', icon: 'hourglass' };
        }
      }

      // Resolver indicador de Aula
      let classIndicator: {
        state: CalendarClassroomState;
        label: string;
        icon: string;
        punctuality?: 'ON_TIME' | 'LATE' | 'UNDETERMINED' | null;
        justification?: 'NONE' | 'PENDING' | 'JUSTIFIED' | 'REJECTED';
      };

      if (!isEnrolled) {
        classIndicator = { state: 'NOT_APPLICABLE', label: 'Sin matrícula vigente', icon: 'minus-circle' };
      } else if (isFuture) {
        classIndicator = { state: 'FUTURE', label: 'Fecha futura', icon: 'calendar' };
      } else if (!isSchoolDay) {
        classIndicator = { state: 'NOT_APPLICABLE', label: dayTypeLabel, icon: 'calendar-off' };
      } else if (hasClassExemption) {
        classIndicator = { state: 'EXEMPT', label: 'Exonerado de asistencia en aula', icon: 'shield-check' };
      } else {
        const cs = classSessionMap.get(dateStr);
        if (cs) {
          if (cs.sessionState === 'CLOSED') {
            if (cs.presence === 'PRESENT') {
              const punct = (cs.punctuality || 'ON_TIME') as 'ON_TIME' | 'LATE' | 'UNDETERMINED';
              const label = punct === 'LATE' ? 'Presente en aula (tarde)' : 'Presente en aula (puntual)';
              const icon = punct === 'LATE' ? 'user-clock' : 'user-check';
              classIndicator = {
                state: 'PRESENT',
                label,
                icon,
                punctuality: punct,
              };
            } else if (cs.presence === 'ABSENT') {
              const just = (cs.justification || 'NONE') as 'NONE' | 'PENDING' | 'JUSTIFIED' | 'REJECTED';
              const label = just === 'JUSTIFIED' ? 'Falta justificada' : 'Falta injustificada';
              const icon = just === 'JUSTIFIED' ? 'file-text' : 'user-x';
              classIndicator = {
                state: 'ABSENT',
                label,
                icon,
                justification: just,
              };
            } else if (cs.presence === 'EXEMPT') {
              classIndicator = { state: 'EXEMPT', label: 'Exonerado de asistencia en aula', icon: 'shield-check' };
            } else {
              // Sin registro en sesión cerrada -> Falta injustificada
              classIndicator = {
                state: 'ABSENT',
                label: 'Falta injustificada',
                icon: 'user-x',
                justification: 'NONE',
              };
            }
          } else if (cs.qualityStatus === 'REQUIRES_REVIEW') {
            classIndicator = { state: 'REQUIRES_REVIEW', label: 'Sesión en revisión / reconciliación', icon: 'alert-triangle' };
          } else {
            // Sesión no cerrada (PLANNED, OPEN, CLOSING)
            classIndicator = { state: 'PENDING', label: 'Sesión de aula en curso', icon: 'hourglass' };
          }
        } else {
          // CRITICAL S9: No convierte datos faltantes en ausencia
          classIndicator = { state: 'PENDING', label: 'Sesión no iniciada / pendiente', icon: 'hourglass' };
        }
      }

      days.push({
        date: dateStr,
        dayOfWeek,
        isSchoolDay,
        dayType,
        dayTypeLabel,
        isFuture,
        gate: gateIndicator,
        classroom: classIndicator,
      });

      curDate.setUTCDate(curDate.getUTCDate() + 1);
    }

    return {
      studentId,
      studentLabel,
      sectionLabel: sectionName,
      startDate,
      endDate,
      days,
      legend: DEFAULT_CALENDAR_LEGEND,
      computedAt: this.clock.now().toISOString(),
    };
  }

  /**
   * Consulta el historial detallado de asistencia por estudiante con preservación estricta de la
   * sección histórica en la que se encontraba el alumno en cada fecha (RF-POR-04, S10, S11).
   */
  async getFamilyHistory(
    actorId: string,
    schoolId: string,
    studentId: string,
    query?: FamilyHistoryQuery
  ): Promise<FamilyHistoryPage> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();

    const rolesRes = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    const roles = rolesRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso denegado: rol no autorizado para portal familiar');
    }

    // 1. Obtener estudiante
    const studentRes = await this.pool.query(
      `SELECT id, given_names, family_names, code
       FROM app.students
       WHERE id = $1 AND school_id = $2`,
      [studentId, schoolId]
    );

    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado');
    }
    const student = studentRes.rows[0];
    const studentLabel = `${student.given_names} ${student.family_names}`;

    // 2. Verificación de autorización por objeto (CURRENT_GUARDIAN_LINK)
    if (isGuardian && !isAdmin) {
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, studentId, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'
        );
      }
    }

    // 3. Resolver fechas
    let startDate: string | undefined;
    let endDate: string | undefined;

    if (query?.month) {
      const match = query.month.match(/^(\d{4})-(\d{2})$/);
      if (!match) {
        throw new ValidationError('Formato de mes debe ser YYYY-MM');
      }
      const y = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      startDate = `${query.month}-01`;
      endDate = `${query.month}-${String(lastDay).padStart(2, '0')}`;
    } else {
      if (query?.startDate && query?.endDate && query.startDate > query.endDate) {
        throw new ValidationError('startDate no puede ser posterior a endDate');
      }
      startDate = query?.startDate;
      endDate = query?.endDate;
    }

    // 4. Obtener matrículas históricas del estudiante (para resolver sección histórica por fecha)
    const enrollmentsRes = await this.pool.query(
      `SELECT en.section_id, en.academic_year_id, en.valid_from, en.valid_to,
              sec.name as section_name
       FROM app.enrollments en
       JOIN app.sections sec ON sec.id = en.section_id
       WHERE en.school_id = $1 AND en.student_id = $2 AND en.status = 'ACTIVE'
       ORDER BY en.valid_from ASC`,
      [schoolId, studentId]
    );

    const currentSectionLabel = enrollmentsRes.rows.length > 0
      ? enrollmentsRes.rows[enrollmentsRes.rows.length - 1].section_name
      : 'Sin sección';

    // 5. Consultar días con actividad
    const daysRes = await this.pool.query(
      `SELECT DISTINCT school_day
       FROM (
         SELECT cs.school_day FROM app.class_sessions cs
         JOIN app.class_results cr ON cr.session_id = cs.id
         WHERE cs.school_id = $1 AND cr.student_id = $2 AND cr.status = 'ACTIVE'
         UNION
         SELECT gd.school_day FROM app.gate_days gd
         JOIN app.gate_entries ge ON ge.gate_day_id = gd.id
         WHERE gd.school_id = $1 AND ge.student_id = $2 AND ge.status = 'ACTIVE'
         UNION
         SELECT cs.school_day FROM app.class_sessions cs
         WHERE cs.school_id = $1 AND cs.section_id IN (
           SELECT section_id FROM app.enrollments WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'
         )
       ) d
       WHERE 1=1
         ${startDate ? 'AND school_day >= $3' : ''}
         ${endDate ? `AND school_day <= $${startDate ? 4 : 3}` : ''}
       ORDER BY school_day DESC`,
      [schoolId, studentId, ...(startDate ? [startDate] : []), ...(endDate ? [endDate] : [])]
    );

    const limit = Math.min(Math.max(query?.limit ?? 20, 1), 100);
    let offset = 0;
    if (query?.cursor) {
      try {
        const decoded = Buffer.from(query.cursor, 'base64').toString('utf8');
        const parsed = parseInt(decoded, 10);
        if (!isNaN(parsed) && parsed >= 0) offset = parsed;
      } catch {
        // cursor inválido -> offset 0
      }
    }

    const totalCount = daysRes.rows.length;
    const paginatedSchoolDays = daysRes.rows.slice(offset, offset + limit).map((r) => {
      return r.school_day instanceof Date ? r.school_day.toISOString().slice(0, 10) : String(r.school_day);
    });

    const nextCursor = offset + limit < totalCount
      ? Buffer.from(String(offset + limit), 'utf8').toString('base64')
      : null;

    // Consultar detalles para estos días
    const items: FamilyHistoryItem[] = [];

    for (const sDay of paginatedSchoolDays) {
      // Resolver sección histórica para este día específico (S11)
      let histSectionId: string = '';
      let histSectionName: string = 'Sin sección';

      const sessionRes = await this.pool.query(
        `SELECT cs.id as session_id, cs.section_id, cs.state as session_state,
                sec.name as section_name,
                cr.id as result_id, cr.presence, cr.punctuality, cr.justification, cr.recorded_at
         FROM app.class_sessions cs
         JOIN app.sections sec ON sec.id = cs.section_id
         LEFT JOIN app.class_results cr ON cr.session_id = cs.id AND cr.student_id = $2 AND cr.status = 'ACTIVE'
         WHERE cs.school_id = $1 AND cs.school_day = $3
           AND (cr.id IS NOT NULL OR cs.section_id IN (
             SELECT section_id FROM app.enrollments
             WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'
               AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)
           ))
         ORDER BY cr.id NULLS LAST
         LIMIT 1`,
        [schoolId, studentId, sDay]
      );

      if (sessionRes.rows.length > 0) {
        histSectionId = sessionRes.rows[0].section_id;
        histSectionName = sessionRes.rows[0].section_name;
      } else {
        const enrMatch = enrollmentsRes.rows.find((en: any) => {
          const vf = en.valid_from instanceof Date ? en.valid_from.toISOString().slice(0, 10) : String(en.valid_from);
          const vt = en.valid_to ? (en.valid_to instanceof Date ? en.valid_to.toISOString().slice(0, 10) : String(en.valid_to)) : '9999-12-31';
          return sDay >= vf && sDay <= vt;
        });
        if (enrMatch) {
          histSectionId = enrMatch.section_id;
          histSectionName = enrMatch.section_name;
        } else if (enrollmentsRes.rows.length > 0) {
          histSectionId = enrollmentsRes.rows[0].section_id;
          histSectionName = enrollmentsRes.rows[0].section_name;
        }
      }

      if (query?.sectionId && histSectionId !== query.sectionId) {
        continue;
      }

      // Puerta
      const gateRes = await this.pool.query(
        `SELECT ge.id, ge.punctuality, ge.justification, ge.observed_at,
                gd.state as gate_state
         FROM app.gate_days gd
         LEFT JOIN LATERAL (
           SELECT id, punctuality, justification, observed_at
           FROM app.gate_entries
           WHERE gate_day_id = gd.id AND student_id = $2 AND status = 'ACTIVE'
           ORDER BY observed_at ASC
           LIMIT 1
         ) ge ON TRUE
         WHERE gd.school_id = $1 AND gd.school_day = $3
         LIMIT 1`,
        [schoolId, studentId, sDay]
      );

      let gateRecord: any = null;
      let gateMissingState: any = null;

      if (gateRes.rows.length > 0) {
        const gr = gateRes.rows[0];
        if (gr.id) {
          gateRecord = {
            id: gr.id,
            context: 'GATE',
            studentId,
            schoolDay: sDay,
            state: 'ENTRY',
            punctuality: gr.punctuality ?? null,
            justification: gr.justification ?? 'NONE',
            recordedAt: gr.observed_at ? (gr.observed_at instanceof Date ? gr.observed_at.toISOString() : String(gr.observed_at)) : null,
          };
        } else {
          gateMissingState = gr.gate_state === 'CLOSED' ? 'NO_ENTRY' : 'PENDING';
        }
      }

      // Aula
      let classroomRecord: any = null;
      let classSessionState: any = null;

      if (sessionRes.rows.length > 0) {
        const sr = sessionRes.rows[0];
        classSessionState = sr.session_state;
        if (sr.result_id) {
          classroomRecord = {
            id: sr.result_id,
            context: 'CLASS',
            studentId,
            schoolDay: sDay,
            state: sr.presence,
            punctuality: sr.punctuality ?? null,
            justification: sr.justification ?? 'NONE',
            recordedAt: sr.recorded_at ? (sr.recorded_at instanceof Date ? sr.recorded_at.toISOString() : String(sr.recorded_at)) : null,
          };
        } else if (sr.session_state === 'CLOSED') {
          classroomRecord = {
            id: randomUUID(),
            context: 'CLASS',
            studentId,
            schoolDay: sDay,
            state: 'ABSENT',
            punctuality: 'UNDETERMINED',
            justification: 'NONE',
            recordedAt: null,
          };
        }
      }

      items.push({
        schoolDay: sDay,
        sectionId: histSectionId,
        sectionName: histSectionName,
        isSchoolDay: true,
        gate: gateRecord,
        gateMissingState,
        classroom: classroomRecord,
        classSessionState,
        relevantCorrection: null,
      });
    }

    return {
      studentId,
      studentLabel,
      currentSectionLabel,
      items,
      nextCursor,
      totalCount,
    };
  }

  /**
   * Genera una constancia individual propia de asistencia escolar para el estudiante vinculado (RF-POR-04).
   */
  async createExport(
    actorId: string,
    schoolId: string,
    studentId: string,
    options?: CreateExportInput
  ): Promise<ExportReceipt> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();

    const rolesRes = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    const roles = rolesRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso denegado: rol no autorizado para generar constancia familiar');
    }

    // 1. Obtener estudiante
    const studentRes = await this.pool.query(
      `SELECT id, given_names, family_names, code
       FROM app.students
       WHERE id = $1 AND school_id = $2`,
      [studentId, schoolId]
    );

    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado');
    }
    const student = studentRes.rows[0];
    const studentLabel = `${student.given_names} ${student.family_names}`;

    // 2. Verificación de autorización por objeto (CURRENT_GUARDIAN_LINK)
    if (isGuardian && !isAdmin) {
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, studentId, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'
        );
      }
    }

    const format = options?.format ?? 'CSV';
    const startDate = options?.startDate ?? '2026-03-01';
    const endDate = options?.endDate ?? today;

    if (startDate > endDate) {
      throw new ValidationError('startDate no puede ser posterior a endDate');
    }

    // 3. Obtener historial para generar el contenido
    const history = await this.getFamilyHistory(actorId, schoolId, studentId, {
      startDate,
      endDate,
      limit: 100,
    });

    let fileContent: string;
    let mimeType: string;
    const fileName = `constancia_${student.code}_${startDate}_${endDate}.${format.toLowerCase()}`;

    if (format === 'CSV') {
      mimeType = 'text/csv';
      const lines = [
        `CONSTANCIA DE ASISTENCIA ESCOLAR`,
        `Estudiante: ${studentLabel}`,
        `Codigo: ${student.code}`,
        `Periodo: ${startDate} a ${endDate}`,
        `Fecha de emision: ${this.clock.now().toISOString()}`,
        ``,
        `Fecha,Seccion,Ingreso_Puerta,Puntualidad_Puerta,Asistencia_Aula,Puntualidad_Aula,Justificacion`,
      ];
      for (const item of history.items) {
        const gateState = item.gate ? item.gate.state : (item.gateMissingState || 'PENDING');
        const gatePunct = item.gate?.punctuality || '';
        const classState = item.classroom ? item.classroom.state : (item.classSessionState || 'PENDING');
        const classPunct = item.classroom?.punctuality || '';
        const classJust = item.classroom?.justification || 'NONE';
        lines.push(`${item.schoolDay},${item.sectionName},${gateState},${gatePunct},${classState},${classPunct},${classJust}`);
      }
      fileContent = lines.join('\n');
    } else {
      mimeType = 'application/pdf';
      fileContent = `%PDF-1.4 CONSTANCIA DE ASISTENCIA ESCOLAR - ${studentLabel} (${student.code}) - PERIODO: ${startDate} A ${endDate}`;
    }

    const exportId = randomUUID();
    const downloadToken = randomBytes(24).toString('hex');
    const expiresAt = new Date(this.clock.now().getTime() + 24 * 60 * 60 * 1000); // 24 horas

    await this.pool.query(
      `INSERT INTO app.exports (
         id, school_id, actor_id, student_id, export_type, format, status,
         file_name, mime_type, file_content, download_token, expires_at, created_at, updated_at
       ) VALUES (
         $1, $2, $3, $4, 'FAMILY_CERTIFICATE', $5, 'READY',
         $6, $7, $8, $9, $10, NOW(), NOW()
       )`,
      [
        exportId,
        schoolId,
        actorId,
        studentId,
        format,
        fileName,
        mimeType,
        fileContent,
        downloadToken,
        expiresAt.toISOString(),
      ]
    );

    return {
      exportId,
      studentId,
      studentLabel,
      fileName,
      format,
      downloadToken,
      expiresAt: expiresAt.toISOString(),
      status: 'READY',
    };
  }

  /**
   * Descarga la constancia o exportación autorizada revalidando estrictamente el acceso y vigencia
   * del vínculo familiar al momento de la descarga (RF-POR-04, S12).
   */
  async downloadExport(
    actorId: string,
    schoolId: string,
    exportId: string,
    downloadToken: string
  ): Promise<DownloadExportResult> {
    await this.assertActiveAccount(actorId);

    const today = this.clock.todaySchoolDay();

    const rolesRes = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    const roles = rolesRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('Acceso denegado: rol no autorizado para descargar constancia');
    }

    // 1. Obtener registro de exportación
    const exportRes = await this.pool.query(
      `SELECT id, school_id, actor_id, student_id, file_name, mime_type, file_content,
              download_token, expires_at, status
       FROM app.exports
       WHERE id = $1 AND school_id = $2`,
      [exportId, schoolId]
    );

    if (exportRes.rows.length === 0) {
      throw new NotFoundError('Exportación no encontrada');
    }
    const exp = exportRes.rows[0];

    // 2. Validar token
    if (exp.download_token !== downloadToken) {
      throw new NotFoundError('Token de descarga inválido');
    }

    // 3. Validar vencimiento
    if (this.clock.now() > new Date(exp.expires_at) || exp.status === 'EXPIRED') {
      throw new ValidationError('El enlace de descarga ha expirado');
    }

    // 4. Invariante S12: Revalidación estricta del vínculo familiar vigente al momento de la descarga
    if (isGuardian && !isAdmin) {
      const linkCheck = await this.pool.query(
        `SELECT l.id
         FROM app.guardian_student_links l
         JOIN app.guardians g ON g.id = l.guardian_id
         WHERE g.account_id = $1
           AND g.school_id = $2
           AND g.status = 'ACTIVE'
           AND l.student_id = $3
           AND l.school_id = $2
           AND l.status = 'ACTIVE'
           AND l.valid_from <= $4
           AND (l.valid_to IS NULL OR l.valid_to >= $4)`,
        [actorId, schoolId, exp.student_id, today]
      );

      if (linkCheck.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso denegado: el vínculo familiar se encuentra revocado o inactivo al momento de descargar'
        );
      }
    }

    return {
      fileName: exp.file_name,
      mimeType: exp.mime_type,
      fileContent: exp.file_content,
    };
  }
}

