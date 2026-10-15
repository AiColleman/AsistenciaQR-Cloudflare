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
}

