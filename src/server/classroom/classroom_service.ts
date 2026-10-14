import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import { StructureService } from '../structure/structure_service.js';
import { StudentService } from '../students/student_service.js';
import {
  ClassSessionView,
  ClassSessionPage,
  ClassRosterStudentItem,
  ClassRosterPage,
  SessionStartInput,
  SessionStartInputSchema,
} from '../contracts/dtos/index.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../contracts/errors.js';

export class ClassroomService {
  constructor(
    private readonly pool: Pool,
    private readonly clock: Clock,
    private readonly authService: AuthService,
    private readonly structureService?: StructureService,
    private readonly studentService?: StudentService
  ) {}

  /**
   * Verifica que el usuario tenga rol de personal autorizado en la escuela (ADMIN o TEACHER) o permiso de aula.
   */
  private async assertClassStaff(actorId: string, schoolId: string): Promise<boolean> {
    const today = this.clock.todaySchoolDay();
    const roleRes = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role IN ('ADMIN', 'TEACHER')
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    if (roleRes.rows.length === 0) {
      throw new ForbiddenError(
        'Acción restringida: el usuario no tiene permisos de aula en esta institución'
      );
    }

    return roleRes.rows.some((r) => r.role === 'ADMIN');
  }

  /**
   * Obtiene los IDs de secciones autorizadas para el actor.
   * Si es ADMIN, tiene acceso a todas las secciones del colegio.
   * Si es TEACHER, tiene acceso a las secciones donde está asignado como CLASS_TUTOR o TEACHER.
   */
  private async getAuthorizedSectionIds(
    actorId: string,
    schoolId: string,
    isAdmin: boolean
  ): Promise<string[]> {
    if (isAdmin) {
      const allSections = await this.pool.query(
        `SELECT id FROM app.sections WHERE school_id = $1`,
        [schoolId]
      );
      return allSections.rows.map((r) => r.id);
    }

    const today = this.clock.todaySchoolDay();
    const assigned = await this.pool.query(
      `SELECT section_id
       FROM app.section_staff_assignments
       WHERE school_id = $1
         AND account_id = $2
         AND status = 'ACTIVE'
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [schoolId, actorId, today]
    );

    const sectionIds = new Set<string>(assigned.rows.map((r) => r.section_id));

    // Verificar también permisos en scope_grants
    const grants = await this.pool.query(
      `SELECT scope_id
       FROM app.scope_grants
       WHERE account_id = $1
         AND permission IN ('class.take', 'class.view')
         AND scope_type = 'SECTION'
         AND valid_from <= $2
         AND (valid_to IS NULL OR valid_to >= $2)
         AND revoked_at IS NULL`,
      [actorId, today]
    );

    for (const g of grants.rows) {
      sectionIds.add(g.scope_id);
    }

    return Array.from(sectionIds);
  }

  /**
   * Mapea una fila de base de datos a ClassSessionView.
   */
  private mapSessionRow(r: any): ClassSessionView {
    const schoolDayStr = r.school_day.toISOString
      ? r.school_day.toISOString().split('T')[0]
      : String(r.school_day).slice(0, 10);

    return {
      id: r.id,
      schoolId: r.school_id,
      sectionId: r.section_id,
      sectionName: r.section_name || undefined,
      gradeName: r.grade_name || undefined,
      shiftName: r.shift_name || undefined,
      schoolDay: schoolDayStr,
      state: r.state,
      qualityStatus: r.quality_status,
      ownerId: r.owner_id || null,
      ownerName: r.owner_given_names
        ? `${r.owner_family_names}, ${r.owner_given_names}`
        : null,
      ownershipVersion: r.ownership_version,
      openedAt: r.opened_at ? new Date(r.opened_at).toISOString() : null,
      closedAt: r.closed_at ? new Date(r.closed_at).toISOString() : null,
      scheduleVersionId: r.schedule_version_id || null,
      rosterVersion: r.roster_version,
      version: r.version,
    };
  }

  /**
   * Lista o materializa bajo demanda las sesiones diarias esperadas de aula (RF-CLA-01).
   * - Cada sección tiene una única sesión por fecha lectiva.
   * - Las sesiones no iniciadas se materializan en estado PLANNED con padrón esperado inmutable.
   * - NUNCA genera ausencias de aula automáticas (las sesiones no iniciadas son PENDING).
   */
  async listClassSessions(
    actorId: string,
    schoolId: string,
    query?: { schoolDay?: string; sectionId?: string; state?: string; limit?: number }
  ): Promise<ClassSessionPage> {
    const isAdmin = await this.assertClassStaff(actorId, schoolId);
    const authorizedSections = await this.getAuthorizedSectionIds(actorId, schoolId, isAdmin);

    if (query?.sectionId && !authorizedSections.includes(query.sectionId)) {
      throw new ForbiddenError(
        'Acción restringida: el docente no tiene asignación ni autorización para operar esta sección'
      );
    }

    const targetSectionIds = query?.sectionId ? [query.sectionId] : authorizedSections;

    if (targetSectionIds.length === 0) {
      return { items: [], nextCursor: null, total: 0 };
    }

    const schoolDay = query?.schoolDay || this.clock.todaySchoolDay();

    // 1. Materializar sesiones en PLANNED para las secciones objetivo si no existen aún
    for (const secId of targetSectionIds) {
      const existing = await this.pool.query(
        `SELECT id FROM app.class_sessions WHERE school_id = $1 AND section_id = $2 AND school_day = $3`,
        [schoolId, secId, schoolDay]
      );

      if (existing.rows.length === 0) {
        // Obtener turno y horario de la sección
        const secRes = await this.pool.query(
          `SELECT sec.id, sec.shift_id, g.id as grade_id, sec.academic_year_id
           FROM app.sections sec
           JOIN app.grades g ON g.id = sec.grade_id
           WHERE sec.id = $1 AND sec.school_id = $2`,
          [secId, schoolId]
        );

        if (secRes.rows.length > 0) {
          const sectionInfo = secRes.rows[0];

          // Buscar horario de aula activo para el turno
          const schRes = await this.pool.query(
            `SELECT id FROM app.schedules
             WHERE school_id = $1
               AND context = 'CLASS'
               AND scope_id = $2
               AND status = 'ACTIVE'
               AND effective_from <= $3
             ORDER BY effective_from DESC
             LIMIT 1`,
            [schoolId, sectionInfo.shift_id, schoolDay]
          );

          const scheduleVersionId = schRes.rows[0]?.id || null;
          const sessionId = randomUUID();

          const client = await this.pool.connect();
          try {
            await client.query('BEGIN');

            await client.query(
              `INSERT INTO app.class_sessions (
                 id, school_id, section_id, school_day, state, quality_status,
                 owner_id, ownership_version, schedule_version_id, roster_version, version
               ) VALUES ($1, $2, $3, $4, 'PLANNED', 'NORMAL', NULL, 0, $5, 1, 1)
               ON CONFLICT (school_id, section_id, school_day) DO NOTHING`,
              [sessionId, schoolId, secId, schoolDay, scheduleVersionId]
            );

            // Materializar snapshot del padrón esperado (class_roster)
            const enrolled = await client.query(
              `SELECT e.student_id, stu.code, stu.given_names, stu.family_names
               FROM app.enrollments e
               JOIN app.students stu ON stu.id = e.student_id
               WHERE e.school_id = $1
                 AND e.section_id = $2
                 AND e.status = 'ACTIVE'
                 AND e.valid_from <= $3
                 AND (e.valid_to IS NULL OR e.valid_to >= $3)
               ORDER BY stu.family_names ASC, stu.given_names ASC`,
              [schoolId, secId, schoolDay]
            );

            for (const stu of enrolled.rows) {
              // Comprobar exenciones vigentes de aula
              const exRes = await client.query(
                `SELECT reason FROM app.exemptions
                 WHERE school_id = $1
                   AND student_id = $2
                   AND context IN ('CLASS', 'ALL')
                   AND start_date <= $3
                   AND end_date >= $3
                   AND status = 'APPROVED'
                 LIMIT 1`,
                [schoolId, stu.student_id, schoolDay]
              );

              const exempt = exRes.rows.length > 0;
              const exemptionReason = exRes.rows[0]?.reason || null;

              const snapshot = {
                sectionId: secId,
                gradeId: sectionInfo.grade_id,
                academicYearId: sectionInfo.academic_year_id,
                code: stu.code,
                givenNames: stu.given_names,
                familyNames: stu.family_names,
              };

              await client.query(
                `INSERT INTO app.class_roster (
                   session_id, school_id, student_id, enrollment_snapshot, exempt, exemption_reason, version
                 ) VALUES ($1, $2, $3, $4, $5, $6, 1)
                 ON CONFLICT (session_id, student_id) DO NOTHING`,
                [sessionId, schoolId, stu.student_id, JSON.stringify(snapshot), exempt, exemptionReason]
              );
            }

            await client.query('COMMIT');
          } catch (err) {
            await client.query('ROLLBACK');
            throw err;
          } finally {
            client.release();
          }
        }
      }
    }

    // 2. Consultar sesiones materializadas
    const conditions: string[] = ['cs.school_id = $1', 'cs.school_day = $2'];
    const params: any[] = [schoolId, schoolDay];

    params.push(targetSectionIds);
    conditions.push(`cs.section_id = ANY($${params.length})`);

    if (query?.state) {
      params.push(query.state);
      conditions.push(`cs.state = $${params.length}`);
    }

    const limit = Math.min(Math.max(query?.limit || 50, 1), 100);
    params.push(limit);

    const res = await this.pool.query(
      `SELECT cs.*,
              sec.name as section_name,
              g.name as grade_name,
              sh.name as shift_name,
              acc.given_names as owner_given_names,
              acc.family_names as owner_family_names
       FROM app.class_sessions cs
       JOIN app.sections sec ON sec.id = cs.section_id
       JOIN app.grades g ON g.id = sec.grade_id
       JOIN app.shifts sh ON sh.id = sec.shift_id
       LEFT JOIN app.accounts acc ON acc.id = cs.owner_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY g.name ASC, sec.name ASC
       LIMIT $${params.length}`,
      params
    );

    const items = res.rows.map((r) => this.mapSessionRow(r));
    return {
      items,
      nextCursor: null,
      total: items.length,
    };
  }

  /**
   * Obtiene una sesión de aula por su ID (RF-CLA-01).
   */
  async getClassSession(
    actorId: string,
    schoolId: string,
    sessionId: string
  ): Promise<ClassSessionView> {
    const isAdmin = await this.assertClassStaff(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT cs.*,
              sec.name as section_name,
              g.name as grade_name,
              sh.name as shift_name,
              acc.given_names as owner_given_names,
              acc.family_names as owner_family_names
       FROM app.class_sessions cs
       JOIN app.sections sec ON sec.id = cs.section_id
       JOIN app.grades g ON g.id = sec.grade_id
       JOIN app.shifts sh ON sh.id = sec.shift_id
       LEFT JOIN app.accounts acc ON acc.id = cs.owner_id
       WHERE cs.id = $1 AND cs.school_id = $2`,
      [sessionId, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Sesión de aula no encontrada');
    }

    const session = res.rows[0];

    if (!isAdmin) {
      const authorizedSections = await this.getAuthorizedSectionIds(actorId, schoolId, false);
      if (!authorizedSections.includes(session.section_id)) {
        throw new ForbiddenError(
          'Acción restringida: el docente no tiene autorización para acceder a esta sesión de aula'
        );
      }
    }

    return this.mapSessionRow(session);
  }

  /**
   * Operación POST /class/sessions/{id}/start (RF-CLA-02).
   * Inicia atómicamente la sesión de aula pasando de PLANNED a OPEN.
   * Reglas:
   * 1. Primer responsable autorizado (docente asignado o ADMIN) asume la titularidad (owner_id) y ownership_version = 1.
   * 2. Concurrencia estricta: si ya fue iniciada por otro, arroja ConflictError (no crea sesiones ni dueños duplicados).
   * 3. Idempotencia: si el mismo propietario reintenta, devuelve la sesión OPEN sin error.
   * 4. Bloquea si la sesión ya está CLOSED (ConflictError).
   * 5. Bloquea si hay desfasaje de expectedVersion (ConflictError).
   * 6. Bloquea si no existe padrón de estudiantes matriculados activos (ConflictError) - no abre listas vacías.
   * 7. Bloquea si la fecha lectiva está suspendida o no es lectiva en el calendario escolar (ConflictError).
   * 8. Emite evento de auditoría en app.audit_events y asegura snapshot de padrón inmutable y horario.
   */
  async startClassSession(
    actorId: string,
    schoolId: string,
    sessionId: string,
    rawInput: SessionStartInput,
    idempotencyKey?: string
  ): Promise<ClassSessionView> {
    const input = SessionStartInputSchema.parse(rawInput);

    // 1. Verificar idempotencia previa si se suministró clave
    if (idempotencyKey) {
      const existingIdem = await this.pool.query(
        `SELECT resource_id FROM app.idempotency_records
         WHERE actor_id = $1 AND operation_name = 'startClassSession' AND idempotency_key = $2 AND state = 'COMPLETED'`,
        [actorId, idempotencyKey]
      );
      if (existingIdem.rows.length > 0 && existingIdem.rows[0].resource_id) {
        return this.getClassSession(actorId, schoolId, existingIdem.rows[0].resource_id);
      }
    }

    // 2. Verificar rol base del actor
    const isAdmin = await this.assertClassStaff(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // 3. Bloquear fila de sesión con FOR UPDATE
      const sessionRes = await client.query(
        `SELECT id, school_id, section_id, school_day, state, quality_status,
                owner_id, ownership_version, opened_by, opened_at, closed_by, closed_at,
                schedule_version_id, roster_version, version
         FROM app.class_sessions
         WHERE id = $1 AND school_id = $2
         FOR UPDATE`,
        [sessionId, schoolId]
      );

      if (sessionRes.rows.length === 0) {
        throw new NotFoundError('Sesión de aula no encontrada');
      }

      const session = sessionRes.rows[0];

      // 4. Si el actor no es ADMIN, verificar asignación específica a la sección
      if (!isAdmin) {
        const staffRes = await client.query(
          `SELECT id FROM app.section_staff_assignments
           WHERE school_id = $1
             AND section_id = $2
             AND account_id = $3
             AND status = 'ACTIVE'
             AND role_type IN ('TUTOR', 'FIRST_REGISTRAR', 'SUBSTITUTE')
             AND valid_from <= $4
             AND (valid_to IS NULL OR valid_to >= $4)`,
          [schoolId, session.section_id, actorId, session.school_day]
        );
        if (staffRes.rows.length === 0) {
          throw new ForbiddenError(
            'Acción restringida: el docente no tiene asignación vigente para operar esta sección'
          );
        }
      }

      // 5. Verificar calendario escolar (días no lectivos / suspendidos)
      const calRes = await client.query(
        `SELECT is_school_day, day_type FROM app.calendar_days
         WHERE school_id = $1 AND date = $2`,
        [schoolId, session.school_day]
      );
      if (calRes.rows.length > 0 && !calRes.rows[0].is_school_day) {
        throw new ConflictError(
          `No se puede iniciar sesión en un día no lectivo o suspendido (${calRes.rows[0].day_type})`
        );
      }

      // 6. Verificar estado de la sesión
      if (session.state === 'CLOSED') {
        throw new ConflictError('La sesión de aula ya se encuentra cerrada');
      }
      if (session.state === 'CLOSING') {
        throw new ConflictError('La sesión de aula está en proceso de finalización');
      }
      if (session.state === 'OPEN') {
        // Idempotencia: si es el mismo dueño, retornar la sesión abierta actual
        if (session.owner_id === actorId) {
          await client.query('COMMIT');
          return this.getClassSession(actorId, schoolId, sessionId);
        }
        // Concurrencia: otro usuario ya inició la sesión
        throw new ConflictError(
          'Conflicto de inicio: la sesión ya fue abierta por otro responsable',
          'SESSION_ALREADY_OPEN',
          {
            ownerId: session.owner_id,
            ownershipVersion: session.ownership_version,
          }
        );
      }

      // 7. En estado PLANNED, validar expectedVersion
      if (session.version !== input.expectedVersion) {
        throw new ConflictError(
          `Desfasaje de versión de sesión: se esperaba versión ${input.expectedVersion}, pero la versión actual es ${session.version}`
        );
      }

      // 8. Verificar padrón de estudiantes matriculados activos (no abrir lista vacía)
      const rosterCountRes = await client.query(
        `SELECT COUNT(*) AS count FROM app.class_roster WHERE session_id = $1`,
        [sessionId]
      );
      const rosterCount = parseInt(rosterCountRes.rows[0].count, 10);

      if (rosterCount === 0) {
        // Si aún no se materializó en class_roster, verificar en app.enrollments
        const enrolledRes = await client.query(
          `SELECT e.student_id, stu.code, stu.given_names, stu.family_names
           FROM app.enrollments e
           JOIN app.students stu ON stu.id = e.student_id
           WHERE e.school_id = $1
             AND e.section_id = $2
             AND e.status = 'ACTIVE'`,
          [schoolId, session.section_id]
        );

        if (enrolledRes.rows.length === 0) {
          throw new ConflictError(
            'No existe padrón válido de estudiantes matriculados activos para esta sección. No se puede iniciar una lista vacía'
          );
        }

        // Materializar snapshot
        const exemptionsRes = await client.query(
          `SELECT student_id, reason FROM app.exemptions
           WHERE school_id = $1
             AND context IN ('CLASS', 'ALL')
             AND status = 'APPROVED'
             AND start_date <= $2
             AND (end_date IS NULL OR end_date >= $2)`,
          [schoolId, session.school_day]
        );
        const exemptionsMap = new Map<string, string>();
        for (const row of exemptionsRes.rows) {
          exemptionsMap.set(row.student_id, row.reason || 'Exención aprobada');
        }

        for (const stu of enrolledRes.rows) {
          const isExempt = exemptionsMap.has(stu.student_id);
          const exemptionReason = exemptionsMap.get(stu.student_id) || null;

          await client.query(
            `INSERT INTO app.class_roster (
               session_id, school_id, student_id, enrollment_snapshot, exempt, exemption_reason, version
             ) VALUES ($1, $2, $3, $4, $5, $6, 1)
             ON CONFLICT (session_id, student_id) DO NOTHING`,
            [
              sessionId,
              schoolId,
              stu.student_id,
              JSON.stringify({
                code: stu.code,
                givenNames: stu.given_names,
                familyNames: stu.family_names,
                status: 'ACTIVE',
              }),
              isExempt,
              exemptionReason,
            ]
          );
        }
      }

      // 9. Asegurar horario de aula
      let scheduleVersionId = session.schedule_version_id;
      if (!scheduleVersionId) {
        const secRes = await client.query(
          `SELECT shift_id FROM app.sections WHERE id = $1 AND school_id = $2`,
          [session.section_id, schoolId]
        );
        if (secRes.rows.length > 0) {
          const schRes = await client.query(
            `SELECT id FROM app.schedules
             WHERE school_id = $1
               AND context = 'CLASS'
               AND scope_id = $2
               AND status = 'ACTIVE'
               AND effective_from <= $3
             ORDER BY effective_from DESC
             LIMIT 1`,
            [schoolId, secRes.rows[0].shift_id, session.school_day]
          );
          scheduleVersionId = schRes.rows[0]?.id || null;
        }
      }

      // 10. Actualizar sesión a OPEN
      const now = this.clock.now();
      const updatedVersion = session.version + 1;
      const ownershipVersion = 1;

      await client.query(
        `UPDATE app.class_sessions
         SET state = 'OPEN',
             owner_id = $1,
             ownership_version = $2,
             opened_by = $1,
             opened_at = $3,
             schedule_version_id = $4,
             version = $5,
             updated_at = $3
         WHERE id = $6`,
        [actorId, ownershipVersion, now, scheduleVersionId, updatedVersion, sessionId]
      );

      // 11. Registrar evento de auditoría
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'CLASS_SESSION_STARTED', 'CLASS_SESSION', $3, gen_random_uuid(), 'Inicio exclusivo de sesión de aula', $4, $5)`,
        [
          schoolId,
          actorId,
          sessionId,
          JSON.stringify({
            sectionId: session.section_id,
            schoolDay: session.school_day,
            ownerId: actorId,
            ownershipVersion,
            scheduleVersionId,
            version: updatedVersion,
          }),
          now,
        ]
      );

      // 12. Registrar registro de idempotencia si se proveyó
      if (idempotencyKey) {
        await client.query(
          `INSERT INTO app.idempotency_records (
             actor_id, operation_name, idempotency_key, request_hash, state, http_status, resource_id
           ) VALUES ($1, 'startClassSession', $2, $3, 'COMPLETED', 200, $4)
           ON CONFLICT DO NOTHING`,
          [
            actorId,
            idempotencyKey,
            Buffer.from(JSON.stringify(input)).toString('base64').substring(0, 64),
            sessionId,
          ]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return this.getClassSession(actorId, schoolId, sessionId);
  }

  /**
   * Obtiene la nómina de estudiantes esperados en el padrón inmutable de la sesión de aula (RF-CLA-01).
   * En sesión PLANNED, los estudiantes son esperados o exentos; NUNCA aparecen ausentes.
   */
  async getClassRoster(
    actorId: string,
    schoolId: string,
    sessionId: string
  ): Promise<ClassRosterPage> {
    const isAdmin = await this.assertClassStaff(actorId, schoolId);

    const sRes = await this.pool.query(
      `SELECT section_id FROM app.class_sessions WHERE id = $1 AND school_id = $2`,
      [sessionId, schoolId]
    );

    if (sRes.rows.length === 0) {
      throw new NotFoundError('Sesión de aula no encontrada');
    }

    const sectionId = sRes.rows[0].section_id;

    if (!isAdmin) {
      const authorizedSections = await this.getAuthorizedSectionIds(actorId, schoolId, false);
      if (!authorizedSections.includes(sectionId)) {
        throw new ForbiddenError(
          'Acción restringida: el docente no tiene autorización para consultar el padrón de esta sección'
        );
      }
    }

    const res = await this.pool.query(
      `SELECT cr.student_id, cr.exempt, cr.exemption_reason,
              stu.code, stu.given_names, stu.family_names, stu.status
       FROM app.class_roster cr
       JOIN app.students stu ON stu.id = cr.student_id
       WHERE cr.session_id = $1 AND cr.school_id = $2
       ORDER BY stu.family_names ASC, stu.given_names ASC`,
      [sessionId, schoolId]
    );

    const items: ClassRosterStudentItem[] = res.rows.map((r) => ({
      studentId: r.student_id,
      code: r.code,
      givenNames: r.given_names,
      familyNames: r.family_names,
      displayName: `${r.family_names}, ${r.given_names}`,
      exempt: Boolean(r.exempt),
      exemptionReason: r.exemption_reason || null,
      status: r.status,
    }));

    return {
      items,
      nextCursor: null,
      total: items.length,
    };
  }
}
