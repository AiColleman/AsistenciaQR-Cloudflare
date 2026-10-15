import { Pool } from 'pg';
import { Clock } from '../utils/clock.js';
import {
  ReportSummaryQuery,
  ReportSummaryQuerySchema,
  SummaryPage,
  SummaryPageSchema,
} from '../contracts/dtos/report.js';
import {
  calculateClassroomIndicators,
  calculateGateIndicators,
  DEFAULT_REPORT_METHODOLOGY,
} from './indicators.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../contracts/errors.js';

export class ReportService {
  constructor(
    private pool: Pool,
    private clock: Clock
  ) {}

  async getReportSummary(
    schoolId: string,
    actorId: string,
    query: ReportSummaryQuery
  ): Promise<SummaryPage> {
    // 1. Validar parámetros de entrada
    const clean = ReportSummaryQuerySchema.parse(query);

    if (clean.from && clean.to && clean.from > clean.to) {
      throw new ValidationError(
        'La fecha de inicio (from) no puede ser posterior a la fecha de fin (to)'
      );
    }

    // 2. Verificar existencia y estado del actor
    const accountRes = await this.pool.query(
      `SELECT id, active FROM app.accounts WHERE id = $1`,
      [actorId]
    );

    if (accountRes.rows.length === 0 || !accountRes.rows[0].active) {
      throw new ForbiddenError('Acceso denegado: cuenta inexistente o inactiva');
    }

    // 3. Autorización por rol institucional (ADMIN_OR_TUTOR_SCOPE)
    const adminCheck = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1 AND school_id = $2 AND role = 'ADMIN'`,
      [actorId, schoolId]
    );

    const isAdmin = adminCheck.rows.length > 0;
    let allowedSectionIds: string[] | null = null;

    const todayStr = this.clock.now().toISOString().substring(0, 10);

    if (!isAdmin) {
      // Verificar si es docente con asignación de tutor activa para la fecha
      const tutorAssignments = await this.pool.query(
        `SELECT section_id
         FROM app.section_staff_assignments
         WHERE school_id = $1
           AND account_id = $2
           AND role_type = 'TUTOR'
           AND status = 'ACTIVE'
           AND valid_from <= $3
           AND (valid_to IS NULL OR valid_to >= $3)`,
        [schoolId, actorId, todayStr]
      );

      if (tutorAssignments.rows.length === 0) {
        throw new ForbiddenError(
          'Acceso restringido: requiere rol de administrador o asignación vigente de tutor de sección'
        );
      }

      allowedSectionIds = tutorAssignments.rows.map((r) => r.section_id);

      // Si envía filtro por sección, debe pertenecer a sus secciones asignadas
      if (clean.sectionId && !allowedSectionIds.includes(clean.sectionId)) {
        throw new ForbiddenError(
          'Acceso restringido: el tutor no tiene asignación vigente sobre la sección solicitada'
        );
      }

      // Si envía filtro por estudiante, debe estar matriculado en una de sus secciones asignadas
      if (clean.studentId) {
        const studentEnrollmentCheck = await this.pool.query(
          `SELECT 1 FROM app.enrollments
           WHERE school_id = $1 AND student_id = $2 AND section_id = ANY($3::UUID[]) AND status = 'ACTIVE'`,
          [schoolId, clean.studentId, allowedSectionIds]
        );

        if (studentEnrollmentCheck.rows.length === 0) {
          throw new ForbiddenError(
            'Acceso restringido: el estudiante no pertenece a la sección asignada al tutor'
          );
        }
      }
    }

    // 4. Determinar año lectivo y rango de fechas
    let academicYearId = clean.academicYearId;
    let fromDate = clean.from;
    let toDate = clean.to;

    if (!academicYearId) {
      const yearRes = await this.pool.query(
        `SELECT id, start_date, end_date
         FROM app.academic_years
         WHERE school_id = $1 AND status = 'ACTIVE'
         ORDER BY start_date DESC
         LIMIT 1`,
        [schoolId]
      );

      if (yearRes.rows.length > 0) {
        academicYearId = yearRes.rows[0].id;
        if (!fromDate) {
          fromDate = new Date(yearRes.rows[0].start_date)
            .toISOString()
            .substring(0, 10);
        }
      } else {
        throw new NotFoundError('No se encontró año académico activo en la institución');
      }
    }

    if (!fromDate) {
      fromDate = '2026-03-01';
    }
    if (!toDate) {
      toDate = todayStr;
    }

    // 5. Determinar etiquetas de alcance (scope)
    let sectionLabel: string | null = null;
    let studentLabel: string | null = null;

    if (clean.sectionId) {
      const secRes = await this.pool.query(
        `SELECT name FROM app.sections WHERE id = $1 AND school_id = $2`,
        [clean.sectionId, schoolId]
      );
      if (secRes.rows.length > 0) {
        sectionLabel = secRes.rows[0].name;
      }
    }

    if (clean.studentId) {
      const stuRes = await this.pool.query(
        `SELECT given_names, family_names FROM app.students WHERE id = $1 AND school_id = $2`,
        [clean.studentId, schoolId]
      );
      if (stuRes.rows.length > 0) {
        studentLabel = `${stuRes.rows[0].given_names} ${stuRes.rows[0].family_names}`;
      }
    }

    // Secciones efectivas a filtrar
    const targetSectionId = clean.sectionId || null;
    const targetSectionIds = !clean.sectionId && allowedSectionIds ? allowedSectionIds : null;
    const targetStudentId = clean.studentId || null;

    // 6. Conteo total de estudiantes en el alcance
    const studentsCountRes = await this.pool.query(
      `SELECT COUNT(DISTINCT student_id) as total_students
       FROM app.enrollments
       WHERE school_id = $1
         AND academic_year_id = $2
         AND status = 'ACTIVE'
         AND ($3::UUID IS NULL OR section_id = $3)
         AND ($4::UUID[] IS NULL OR section_id = ANY($4))
         AND ($5::UUID IS NULL OR student_id = $5)`,
      [schoolId, academicYearId, targetSectionId, targetSectionIds, targetStudentId]
    );
    const totalStudents = parseInt(studentsCountRes.rows[0]?.total_students || '0', 10);

    // 7. Conteo de días escolares lectivos evaluados en el período
    const daysCountRes = await this.pool.query(
      `SELECT COUNT(DISTINCT school_day) as total_days
       FROM app.class_sessions
       WHERE school_id = $1
         AND school_day >= $2 AND school_day <= $3
         AND ($4::UUID IS NULL OR section_id = $4)
         AND ($5::UUID[] IS NULL OR section_id = ANY($5))`,
      [schoolId, fromDate, toDate, targetSectionId, targetSectionIds]
    );
    const totalSchoolDays = parseInt(daysCountRes.rows[0]?.total_days || '0', 10);

    // 8. Cálculo de indicadores de Aula (si context !== 'GATE')
    let classroomIndicators = null;

    if (clean.context !== 'GATE') {
      const sessionsRes = await this.pool.query(
        `SELECT cs.id as session_id, cs.school_day, cs.state, cs.quality_status, cs.section_id,
                enr.student_id,
                cr.id as result_id, cr.presence, cr.punctuality, cr.justification,
                ex.id as formal_exemption_id
         FROM app.class_sessions cs
         JOIN app.enrollments enr ON enr.section_id = cs.section_id AND enr.status = 'ACTIVE'
              AND enr.valid_from <= cs.school_day AND (enr.valid_to IS NULL OR enr.valid_to >= cs.school_day)
         LEFT JOIN app.class_results cr ON cr.session_id = cs.id AND cr.student_id = enr.student_id AND cr.status = 'ACTIVE'
         LEFT JOIN app.exemptions ex ON ex.school_id = cs.school_id AND ex.student_id = enr.student_id
              AND ex.context IN ('CLASS', 'ALL') AND ex.status = 'APPROVED'
              AND ex.start_date <= cs.school_day AND ex.end_date >= cs.school_day
         WHERE cs.school_id = $1
           AND cs.school_day >= $2 AND cs.school_day <= $3
           AND ($4::UUID IS NULL OR cs.section_id = $4)
           AND ($5::UUID[] IS NULL OR cs.section_id = ANY($5))
           AND ($6::UUID IS NULL OR enr.student_id = $6)
         ORDER BY cs.school_day ASC`,
        [schoolId, fromDate, toDate, targetSectionId, targetSectionIds, targetStudentId]
      );

      let crPresent = 0;
      let crAbsentJustified = 0;
      let crAbsentUnjustified = 0;
      let crExempt = 0;
      let crPending = 0;
      let crOnTime = 0;
      let crLate = 0;
      let crUndetermined = 0;

      for (const row of sessionsRes.rows) {
        const isExempt = !!row.formal_exemption_id || row.presence === 'EXEMPT';

        if (row.state === 'CLOSED' && row.quality_status !== 'REQUIRES_REVIEW') {
          if (isExempt) {
            crExempt++;
          } else if (row.presence === 'PRESENT') {
            crPresent++;
            if (row.punctuality === 'ON_TIME') crOnTime++;
            else if (row.punctuality === 'LATE') crLate++;
            else crUndetermined++;
          } else if (row.presence === 'ABSENT') {
            if (row.justification === 'JUSTIFIED') crAbsentJustified++;
            else crAbsentUnjustified++;
          } else {
            crPending++;
          }
        } else {
          // Sesión abierta, planificada o en revisión
          if (isExempt) crExempt++;
          else crPending++;
        }
      }

      classroomIndicators = calculateClassroomIndicators({
        present: crPresent,
        absentJustified: crAbsentJustified,
        absentUnjustified: crAbsentUnjustified,
        exempt: crExempt,
        pending: crPending,
        onTime: crOnTime,
        late: crLate,
        undetermined: crUndetermined,
      });
    }

    // 9. Cálculo de indicadores de Puerta (si context !== 'CLASSROOM')
    let gateIndicators = null;

    if (clean.context !== 'CLASSROOM') {
      const gateDaysRes = await this.pool.query(
        `SELECT gd.id as gate_day_id, gd.school_day, gd.state,
                enr.student_id,
                ge.id as entry_id, ge.punctuality,
                ex.id as formal_exemption_id
         FROM app.gate_days gd
         JOIN (
           SELECT DISTINCT student_id, section_id
           FROM app.enrollments
           WHERE school_id = $1 AND status = 'ACTIVE'
             AND ($4::UUID IS NULL OR section_id = $4)
             AND ($5::UUID[] IS NULL OR section_id = ANY($5))
             AND ($6::UUID IS NULL OR student_id = $6)
         ) enr ON TRUE
         LEFT JOIN app.gate_entries ge ON ge.gate_day_id = gd.id AND ge.student_id = enr.student_id AND ge.status = 'ACTIVE'
         LEFT JOIN app.exemptions ex ON ex.school_id = gd.school_id AND ex.student_id = enr.student_id
              AND ex.context IN ('GATE', 'ALL') AND ex.status = 'APPROVED'
              AND ex.start_date <= gd.school_day AND ex.end_date >= gd.school_day
         WHERE gd.school_id = $1
           AND gd.school_day >= $2 AND gd.school_day <= $3
         ORDER BY gd.school_day ASC`,
        [schoolId, fromDate, toDate, targetSectionId, targetSectionIds, targetStudentId]
      );

      let gEntries = 0;
      let gNoEntry = 0;
      let gExempt = 0;
      let gPending = 0;
      let gOnTime = 0;
      let gLate = 0;
      let gUndetermined = 0;

      for (const row of gateDaysRes.rows) {
        const isExempt = !!row.formal_exemption_id;

        if (row.state === 'CLOSED') {
          if (isExempt) {
            gExempt++;
          } else if (row.entry_id) {
            gEntries++;
            if (row.punctuality === 'ON_TIME') gOnTime++;
            else if (row.punctuality === 'LATE') gLate++;
            else gUndetermined++;
          } else {
            gNoEntry++;
          }
        } else {
          // Jornada abierta o en revisión
          if (isExempt) gExempt++;
          else gPending++;
        }
      }

      gateIndicators = calculateGateIndicators({
        entries: gEntries,
        noEntry: gNoEntry,
        exempt: gExempt,
        pending: gPending,
        onTime: gOnTime,
        late: gLate,
        undetermined: gUndetermined,
      });
    }

    const summaryResult: SummaryPage = {
      schoolId,
      academicYearId: academicYearId!,
      period: {
        from: fromDate,
        to: toDate,
      },
      scope: {
        sectionId: clean.sectionId || null,
        sectionLabel,
        studentId: clean.studentId || null,
        studentLabel,
      },
      totalStudents,
      totalSchoolDays,
      classroom: classroomIndicators,
      gate: gateIndicators,
      methodology: DEFAULT_REPORT_METHODOLOGY,
      generatedAt: this.clock.now().toISOString(),
      generatedBy: actorId,
    };

    return SummaryPageSchema.parse(summaryResult);
  }
}
