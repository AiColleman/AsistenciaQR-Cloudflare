import { Pool } from 'pg';
import { randomUUID, createHash } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import { GateService } from '../gate/gate_service.js';
import {
  CorrectionInputSchema,
  CorrectionInput,
  DecisionInputSchema,
  DecisionInput,
  CorrectionView,
  UploadTicketInputSchema,
  UploadTicketInput,
  UploadTicket,
  CorrectionPage,
  VersionedReasonSchema,
  VersionedReason,
} from '../contracts/dtos/index.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../contracts/errors.js';

export class CorrectionService {
  constructor(
    private readonly pool: Pool,
    private readonly clock: Clock,
    private readonly authService: AuthService,
    private readonly gateService?: GateService
  ) {}

  /**
   * Verifica si el actor tiene rol ADMIN vigente en la escuela.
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede realizar esta acción');
    }
  }

  /**
   * Genera un ticket temporal para carga de evidencia privada o importación (RF-STU-04, RF-COR-01).
   */
  async createUploadTicket(
    actorId: string,
    schoolId: string,
    input: UploadTicketInput
  ): Promise<UploadTicket> {
    const validated = UploadTicketInputSchema.parse(input);

    if (validated.purpose === 'IMPORT') {
      await this.assertAdmin(actorId, schoolId);
    } else if (validated.purpose === 'JUSTIFICATION') {
      // Permiso AUTHORIZED_PURPOSE: ADMIN, TEACHER o GUARDIAN vinculado a la escuela
      const today = this.clock.todaySchoolDay();
      const roleRes = await this.pool.query(
        `SELECT role FROM app.account_roles
         WHERE account_id = $1
           AND school_id = $2
           AND role IN ('ADMIN', 'TEACHER', 'CONTROL_STAFF')
           AND valid_from <= $3
           AND (valid_to IS NULL OR valid_to >= $3)`,
        [actorId, schoolId, today]
      );

      let isAuthorized = roleRes.rows.length > 0;

      if (!isAuthorized) {
        // Verificar si es apoderado con estudiantes activos en la escuela
        const guardRes = await this.pool.query(
          `SELECT 1 FROM app.guardians g
           JOIN app.guardian_student_links gsl ON gsl.guardian_id = g.id
           JOIN app.students s ON s.id = gsl.student_id
           WHERE g.account_id = $1
             AND s.school_id = $2
             AND gsl.status = 'ACTIVE'
             AND s.status = 'ACTIVE'`,
          [actorId, schoolId]
        );
        if (guardRes.rows.length > 0) {
          isAuthorized = true;
        }
      }

      if (!isAuthorized) {
        throw new ForbiddenError(
          'Acción restringida: solo personal autorizado o apoderados con estudiantes activos pueden generar tickets de sustento'
        );
      }
    }

    const ticketId = randomUUID();
    const safeName = validated.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `evidence/${schoolId}/${ticketId}_${safeName}`;
    const expiresAt = new Date(this.clock.now().getTime() + 15 * 60 * 1000).toISOString();

    return {
      objectKey,
      uploadUrl: `/api/uploads/evidence?ticket=${ticketId}`,
      expiresAt,
    };
  }

  /**
   * Verifica los permisos del solicitante de una corrección.
   * - Apoderado: solo JUSTIFICATION sobre estudiante vinculado; requestedChange sin presencia/puntualidad/sustitución.
   * - Docente: en CLASS restringido a secciones a su cargo o que enseña; en GATE requiere permisos de puerta.
   * - Personal de puerta: solo GATE.
   * - ADMIN: ambos contextos.
   */
  private async assertRequester(
    actorId: string,
    schoolId: string,
    context: 'GATE' | 'CLASS',
    studentId: string,
    type: string,
    requestedChange: any
  ): Promise<void> {
    const today = this.clock.todaySchoolDay();

    // 1. Roles del personal
    const staffRes = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role IN ('ADMIN', 'CONTROL_STAFF', 'TEACHER')
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    const staffRoles = staffRes.rows.map((r) => r.role);
    const isAdmin = staffRoles.includes('ADMIN');
    const isControlStaff = staffRoles.includes('CONTROL_STAFF');
    const isTeacher = staffRoles.includes('TEACHER');

    // 2. Verificar vinculación de apoderado con el estudiante
    const guardRes = await this.pool.query(
      `SELECT gsl.relationship
       FROM app.guardian_student_links gsl
       JOIN app.guardians g ON g.id = gsl.guardian_id
       WHERE g.account_id = $1
         AND gsl.student_id = $2
         AND gsl.status = 'ACTIVE'`,
      [actorId, studentId]
    );
    const isGuardian = guardRes.rows.length > 0;

    // Si no tiene rol de personal ni es apoderado del alumno:
    if (staffRoles.length === 0 && !isGuardian) {
      throw new ForbiddenError(
        'Acción restringida: el usuario no tiene permisos para solicitar correcciones sobre este estudiante'
      );
    }

    // 3. Reglas específicas para apoderado (o usuario actuando como apoderado)
    if (!isAdmin && !isControlStaff && isGuardian && !isTeacher) {
      if (type !== 'JUSTIFICATION') {
        throw new ForbiddenError(
          'Acción restringida: el apoderado solo puede solicitar justificaciones (JUSTIFICATION) para sus estudiantes vinculados'
        );
      }
      if (
        requestedChange.presence !== undefined ||
        requestedChange.punctuality !== undefined ||
        requestedChange.replacementStudentId !== undefined
      ) {
        throw new ValidationError(
          'El apoderado no puede solicitar cambios de presencia, puntualidad ni sustitución de estudiante'
        );
      }
      return;
    }

    // 4. Reglas específicas para docente (TEACHER sin ADMIN)
    if (isTeacher && !isAdmin) {
      if (context === 'GATE') {
        if (isGuardian && type === 'JUSTIFICATION') {
          if (
            requestedChange.presence !== undefined ||
            requestedChange.punctuality !== undefined ||
            requestedChange.replacementStudentId !== undefined
          ) {
            throw new ValidationError(
              'El apoderado no puede solicitar cambios de presencia, puntualidad ni sustitución de estudiante'
            );
          }
          return;
        }
        if (!isControlStaff) {
          throw new ForbiddenError(
            'Acción restringida: un docente no tiene permisos para solicitar correcciones en el contexto de puerta'
          );
        }
      } else if (context === 'CLASS') {
        // Verificar que el estudiante pertenezca a una sección asignada al docente
        const assignRes = await this.pool.query(
          `SELECT 1 FROM app.enrollments e
           JOIN app.section_staff_assignments ssa ON ssa.section_id = e.section_id
           WHERE e.student_id = $1
             AND ssa.account_id = $2
             AND ssa.status = 'ACTIVE'
             AND ssa.valid_from <= $3
             AND (ssa.valid_to IS NULL OR ssa.valid_to >= $3)
           UNION
           SELECT 1 FROM app.class_sessions cs
           JOIN app.enrollments e ON e.section_id = cs.section_id
           WHERE e.student_id = $1
             AND (cs.owner_id = $2 OR cs.opened_by = $2 OR cs.closed_by = $2)`,
          [studentId, actorId, today]
        );

        if (assignRes.rows.length === 0) {
          throw new ForbiddenError(
            'Acción restringida: el docente solo puede solicitar correcciones de aula para secciones asignadas o a su cargo'
          );
        }
        return;
      }
    }

    // 5. Personal de puerta en aula (sin rol de docente/admin)
    if (isControlStaff && !isAdmin && !isTeacher && context === 'CLASS') {
      if (isGuardian && type === 'JUSTIFICATION') {
        return;
      }
      throw new ForbiddenError(
        'Acción restringida: el personal de puerta no puede solicitar correcciones en el contexto de aula'
      );
    }
  }

  /**
   * Mapea una fila de base de datos a CorrectionView.
   */
  private mapCorrectionRow(r: any): CorrectionView {
    const schoolDayStr = r.school_day.toISOString
      ? r.school_day.toISOString().split('T')[0]
      : String(r.school_day).slice(0, 10);

    return {
      id: r.id,
      schoolId: r.school_id,
      context: r.context,
      targetId: r.target_id || null,
      studentId: r.student_id,
      schoolDay: schoolDayStr,
      type: r.type,
      status: r.status,
      requestedChange: typeof r.requested_change === 'string'
        ? JSON.parse(r.requested_change)
        : r.requested_change || {},
      reason: r.reason,
      evidenceKey: r.evidence_key || null,
      requestedBy: r.requested_by,
      requestedAt: new Date(r.requested_at).toISOString(),
      decidedBy: r.decided_by || null,
      decidedAt: r.decided_at ? new Date(r.decided_at).toISOString() : null,
      decisionReason: r.decision_reason || null,
      version: r.version,
    };
  }

  /**
   * Registra una intención de cambio, justificación o llegada extemporánea (RF-GAT-07, RF-COR-01).
   * La solicitud queda en estado SUBMITTED y NO altera registros de asistencia antes de su decisión.
   */
  async requestCorrection(
    actorId: string,
    schoolId: string,
    input: CorrectionInput,
    options?: { idempotencyKey?: string }
  ): Promise<CorrectionView> {
    const validated = CorrectionInputSchema.parse(input);

    // 1. Idempotencia previa si se suministró clave
    if (options?.idempotencyKey) {
      const existingIdem = await this.pool.query(
        `SELECT resource_id, response_body FROM app.idempotency_records
         WHERE actor_id = $1 AND operation_name = 'requestCorrection' AND idempotency_key = $2 AND state = 'COMPLETED'`,
        [actorId, options.idempotencyKey]
      );
      if (existingIdem.rows.length > 0) {
        if (existingIdem.rows[0].resource_id) {
          return this.getCorrection(actorId, schoolId, existingIdem.rows[0].resource_id);
        }
        if (existingIdem.rows[0].response_body) {
          const body = existingIdem.rows[0].response_body;
          return typeof body === 'string' ? JSON.parse(body) : body;
        }
      }
    }

    await this.assertRequester(
      actorId,
      schoolId,
      validated.context,
      validated.studentId,
      validated.type,
      validated.requestedChange
    );

    // Validar que el estudiante exista y esté activo en la institución
    const stuRes = await this.pool.query(
      `SELECT id, status FROM app.students WHERE id = $1 AND school_id = $2`,
      [validated.studentId, schoolId]
    );
    if (stuRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }
    if (stuRes.rows[0].status !== 'ACTIVE') {
      throw new ConflictError('El estudiante no se encuentra en estado activo');
    }

    // Si el contexto es GATE y se especificó targetId, validar jornada
    if (validated.context === 'GATE' && validated.targetId) {
      const gdRes = await this.pool.query(
        `SELECT id, state, school_day FROM app.gate_days WHERE id = $1 AND school_id = $2`,
        [validated.targetId, schoolId]
      );
      if (gdRes.rows.length === 0) {
        throw new NotFoundError('Jornada de puerta no encontrada');
      }
    }

    // Si el contexto es CLASS y se especificó targetId, validar sesión de clase
    if (validated.context === 'CLASS' && validated.targetId) {
      const csRes = await this.pool.query(
        `SELECT id, state, section_id, school_day FROM app.class_sessions WHERE id = $1 AND school_id = $2`,
        [validated.targetId, schoolId]
      );
      if (csRes.rows.length === 0) {
        throw new NotFoundError('Sesión de clase no encontrada');
      }
    }

    const now = this.clock.now();
    const correctionId = randomUUID();

    await this.pool.query(
      `INSERT INTO app.corrections (
         id, school_id, context, target_id, student_id, school_day,
         type, status, requested_change, reason, evidence_key,
         requested_by, requested_at, version, created_at, updated_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, 'SUBMITTED', $8, $9, $10,
         $11, $12, 1, $12, $12
       )`,
      [
        correctionId,
        schoolId,
        validated.context,
        validated.targetId || null,
        validated.studentId,
        validated.schoolDay,
        validated.type,
        JSON.stringify(validated.requestedChange),
        validated.reason.trim(),
        validated.evidenceKey || null,
        actorId,
        now,
      ]
    );

    // Auditar creación de solicitud
    await this.pool.query(
      `INSERT INTO app.audit_events (
         school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
       ) VALUES ($1, $2, 'CORRECTION_REQUESTED', 'CORRECTION', $3, gen_random_uuid(), $4, $5, $6)`,
      [
        schoolId,
        actorId,
        correctionId,
        validated.reason.trim(),
        JSON.stringify({
          context: validated.context,
          type: validated.type,
          studentId: validated.studentId,
          schoolDay: validated.schoolDay,
        }),
        now,
      ]
    );

    const result: CorrectionView = {
      id: correctionId,
      schoolId,
      context: validated.context,
      targetId: validated.targetId || null,
      studentId: validated.studentId,
      schoolDay: validated.schoolDay,
      type: validated.type,
      status: 'SUBMITTED',
      requestedChange: validated.requestedChange,
      reason: validated.reason.trim(),
      evidenceKey: validated.evidenceKey || null,
      requestedBy: actorId,
      requestedAt: now.toISOString(),
      decidedBy: null,
      decidedAt: null,
      decisionReason: null,
      version: 1,
    };

    // Guardar en app.idempotency_records si se suministró clave
    if (options?.idempotencyKey) {
      const requestHash = createHash('sha256').update(JSON.stringify(validated)).digest('hex');
      await this.pool.query(
        `INSERT INTO app.idempotency_records (
           actor_id, operation_name, idempotency_key, request_hash, state, http_status, resource_id, response_body, expires_at
         ) VALUES ($1, 'requestCorrection', $2, $3, 'COMPLETED', 201, $4, $5, NOW() + INTERVAL '7 days')
         ON CONFLICT (actor_id, operation_name, idempotency_key) DO UPDATE
         SET resource_id = EXCLUDED.resource_id, response_body = EXCLUDED.response_body`,
        [actorId, options.idempotencyKey, requestHash, correctionId, JSON.stringify(result)]
      );
    }

    return result;
  }


  /**
   * Resuelve una solicitud de corrección (RF-GAT-07, RF-COR-02).
   * - Restricción de auto-aprobación: el solicitante no puede aprobar su propia solicitud.
   * - Restricción de contexto puerta: solo ADMIN puede decidir correcciones en GATE (docente/tutor y portero rechazados).
   * - En aprobación de GATE: persiste ingreso en app.gate_entries con method EXCEPTIONAL,
   *   conservando la hora declarada y la fecha de aprobación, sin alterar aula.
   */
  async decideCorrection(
    actorId: string,
    schoolId: string,
    correctionId: string,
    input: DecisionInput
  ): Promise<CorrectionView> {
    const validated = DecisionInputSchema.parse(input);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Obtener y bloquear la corrección
      const corrRes = await client.query(
        `SELECT * FROM app.corrections WHERE id = $1 AND school_id = $2 FOR UPDATE`,
        [correctionId, schoolId]
      );

      if (corrRes.rows.length === 0) {
        throw new NotFoundError('Solicitud de corrección no encontrada');
      }

      const correction = corrRes.rows[0];

      // 2. Validar estado de la solicitud
      if (correction.status !== 'SUBMITTED') {
        throw new ConflictError('La solicitud de corrección ya fue resuelta previamente');
      }

      // 3. Concurrencia optimista (expectedVersion)
      if (correction.version !== validated.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia al resolver la corrección: versión actual (${correction.version}) difiere de la esperada (${validated.expectedVersion})`
        );
      }

      // 4. Verificación de permisos según el contexto (antes de reglas de dominio particulares)
      const today = this.clock.todaySchoolDay();
      const adminRes = await client.query(
        `SELECT role FROM app.account_roles
         WHERE account_id = $1
           AND school_id = $2
           AND role = 'ADMIN'
           AND valid_from <= $3
           AND (valid_to IS NULL OR valid_to >= $3)`,
        [actorId, schoolId, today]
      );
      const isAdmin = adminRes.rows.length > 0;

      if (correction.context === 'GATE') {
        // En contexto GATE, solo ADMIN puede decidir
        if (!isAdmin) {
          throw new ForbiddenError(
            'Acción restringida: solo un administrador vigente de la institución puede decidir correcciones en el contexto de puerta'
          );
        }
      } else if (correction.context === 'CLASS') {
        // En contexto CLASS, puede decidir ADMIN o el tutor vigente de la sección del estudiante
        if (!isAdmin) {
          let sectionId: string | null = null;
          if (correction.target_id) {
            const sessRes = await client.query(
              `SELECT section_id FROM app.class_sessions WHERE id = $1 AND school_id = $2`,
              [correction.target_id, schoolId]
            );
            if (sessRes.rows.length > 0) {
              sectionId = sessRes.rows[0].section_id;
            }
          }

          if (!sectionId) {
            const enrRes = await client.query(
              `SELECT section_id FROM app.enrollments
               WHERE student_id = $1 AND school_id = $2 AND status = 'ACTIVE'
                 AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)
               ORDER BY valid_from DESC LIMIT 1`,
              [correction.student_id, schoolId, correction.school_day]
            );
            if (enrRes.rows.length > 0) {
              sectionId = enrRes.rows[0].section_id;
            }
          }

          if (!sectionId) {
            throw new ConflictError(
              'No se encontró la sección correspondiente al estudiante para validar al tutor'
            );
          }

          const tutorRes = await client.query(
            `SELECT 1 FROM app.section_staff_assignments
             WHERE section_id = $1
               AND account_id = $2
               AND role_type = 'TUTOR'
               AND status = 'ACTIVE'
               AND valid_from <= $3
               AND (valid_to IS NULL OR valid_to >= $3)`,
            [sectionId, actorId, correction.school_day]
          );

          if (tutorRes.rows.length === 0) {
            throw new ForbiddenError(
              'Acción restringida: solo el tutor vigente de la sección o un administrador puede decidir correcciones de aula'
            );
          }
        }
      }

      // 5. Prohibición estricta de auto-aprobación (DT conservadora)
      if (correction.requested_by === actorId) {
        throw new ConflictError(
          'No se permite auto-aprobación: el usuario que solicita no puede resolver su propia solicitud'
        );
      }

      const now = this.clock.now();
      const newVersion = correction.version + 1;

      // 6. Si es aprobada y el contexto es GATE, aplicar el efecto en app.gate_entries
      if (validated.decision === 'APPROVED' && correction.context === 'GATE') {
        const requestedChange = typeof correction.requested_change === 'string'
          ? JSON.parse(correction.requested_change)
          : correction.requested_change || {};

        // Resolver gate_day_id
        let gateDayId = correction.target_id;
        if (!gateDayId) {
          const gdRes = await client.query(
            `SELECT gd.id 
             FROM app.gate_days gd
             JOIN app.gate_expected ge ON ge.gate_day_id = gd.id
             WHERE gd.school_id = $1 AND gd.school_day = $2 AND ge.student_id = $3
             LIMIT 1`,
            [schoolId, correction.school_day, correction.student_id]
          );
          if (gdRes.rows.length === 0) {
            throw new ConflictError(
              'No se encontró jornada de puerta correspondiente para registrar el ingreso excepcional'
            );
          }
          gateDayId = gdRes.rows[0].id;
        }

        // Obtener un punto físico de ingreso de la institución
        let gatePointId: string | null = null;
        const gpRes = await client.query(
          `SELECT id FROM app.gate_points WHERE school_id = $1 AND active = TRUE LIMIT 1`,
          [schoolId]
        );
        if (gpRes.rows.length > 0) {
          gatePointId = gpRes.rows[0].id;
        } else {
          const anyGp = await client.query(
            `SELECT id FROM app.gate_points WHERE school_id = $1 LIMIT 1`,
            [schoolId]
          );
          if (anyGp.rows.length > 0) {
            gatePointId = anyGp.rows[0].id;
          }
        }

        if (!gatePointId) {
          throw new ConflictError('No existe ningún punto de ingreso configurado en la institución');
        }

        // Hora declarada de llegada
        const effectiveArrival = requestedChange.effectiveArrivalAt
          ? new Date(requestedChange.effectiveArrivalAt)
          : now;

        // Determinar puntualidad sugerida según horario o especificación
        let punctuality = requestedChange.punctuality || 'UNDETERMINED';
        if (punctuality === 'UNDETERMINED') {
          const schRes = await client.query(
            `SELECT s.late_from
             FROM app.gate_days gd
             JOIN app.schedules s ON s.id = gd.schedule_version_id
             WHERE gd.id = $1`,
            [gateDayId]
          );
          if (schRes.rows.length > 0 && schRes.rows[0].late_from) {
            const lateFrom = String(schRes.rows[0].late_from);
            const localTimeStr = new Intl.DateTimeFormat('en-GB', {
              timeZone: 'America/Lima',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            }).format(effectiveArrival);

            punctuality = localTimeStr < lateFrom ? 'ON_TIME' : 'LATE';
          }
        }

        const entryId = randomUUID();

        // Insertar o actualizar ingreso de puerta excepcional
        await client.query(
          `INSERT INTO app.gate_entries (
             id, school_id, gate_day_id, gate_point_id, student_id, scan_context_id,
             credential_id, observed_at, method, time_source, status,
             punctuality, effective_arrival_at, recorded_at, actor_id, version, created_at, updated_at
           ) VALUES (
             $1, $2, $3, $4, $5, NULL,
             NULL, $6, 'EXCEPTIONAL', 'DECLARED', 'ACTIVE',
             $7, $6, $8, $9, 1, $8, $8
           )
           ON CONFLICT (gate_day_id, student_id) WHERE status = 'ACTIVE'
           DO UPDATE SET
             effective_arrival_at = $6,
             punctuality = $7,
             method = 'EXCEPTIONAL',
             time_source = 'DECLARED_CORRECTION',
             actor_id = $9,
             version = app.gate_entries.version + 1,
             updated_at = $8`,
          [
            entryId,
            schoolId,
            gateDayId,
            gatePointId,
            correction.student_id,
            effectiveArrival,
            punctuality,
            now,
            actorId,
          ]
        );

        const schoolDayStr = correction.school_day instanceof Date
          ? correction.school_day.toISOString().split('T')[0]
          : String(correction.school_day).slice(0, 10);

        // Emitir evento outbox normativo GateEntryCorrected.v1
        const eventId = randomUUID();
        const correlationId = randomUUID();
        await client.query(
          `INSERT INTO app.outbox_events (
             event_id, event_type, schema_version, school_id, aggregate_type, aggregate_id, aggregate_version, correlation_id, payload, occurred_at
           ) VALUES ($1, 'GateEntryCorrected.v1', 1, $2, 'GATE_ENTRY', $3, 1, $4, $5, $6)`,
          [
            eventId,
            schoolId,
            entryId,
            correlationId,
            JSON.stringify({
              studentId: correction.student_id,
              schoolDay: schoolDayStr,
              context: 'GATE',
              entryId,
              effectiveArrivalAt: effectiveArrival.toISOString(),
              recordedAt: now.toISOString(),
              method: 'EXCEPTIONAL',
              timeSource: 'DECLARED',
              decidedBy: actorId,
              correctionId,
            }),
            now,
          ]
        );

        // Auditar en app.audit_events
        await client.query(
          `INSERT INTO app.audit_events (
             school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
           ) VALUES ($1, $2, 'GATE_ENTRY_EXCEPTIONAL_APPROVED', 'GATE_ENTRY', $3, gen_random_uuid(), $4, $5, $6)`,
          [
            schoolId,
            actorId,
            entryId,
            validated.reason.trim(),
            JSON.stringify({
              correctionId,
              studentId: correction.student_id,
              declaredArrival: effectiveArrival.toISOString(),
              approvedAt: now.toISOString(),
            }),
            now,
          ]
        );
      }

      // 6b. Si es aprobada y el contexto es CLASS, aplicar el efecto en app.class_results
      if (validated.decision === 'APPROVED' && correction.context === 'CLASS') {
        const requestedChange = typeof correction.requested_change === 'string'
          ? JSON.parse(correction.requested_change)
          : correction.requested_change || {};

        const schoolDayStr = correction.school_day instanceof Date
          ? correction.school_day.toISOString().split('T')[0]
          : String(correction.school_day).slice(0, 10);

        // Resolver sesión de clase
        let sessionId = correction.target_id;
        if (!sessionId) {
          const sessRes = await client.query(
            `SELECT cs.id FROM app.class_sessions cs
             JOIN app.enrollments e ON e.section_id = cs.section_id
             WHERE cs.school_id = $1 AND cs.school_day = $2 AND e.student_id = $3
             ORDER BY cs.created_at DESC LIMIT 1`,
            [schoolId, correction.school_day, correction.student_id]
          );
          if (sessRes.rows.length > 0) {
            sessionId = sessRes.rows[0].id;
          }
        }

        if (!sessionId) {
          throw new ConflictError(
            'No se encontró una sesión de clase correspondiente para aplicar la corrección de aula'
          );
        }

        let targetResultId: string = randomUUID();

        if (correction.type === 'LATE_ARRIVAL') {
          const effectiveArrival = requestedChange.effectiveArrivalAt
            ? new Date(requestedChange.effectiveArrivalAt)
            : now;
          const punctuality = requestedChange.punctuality || 'UNDETERMINED';

          const existingRes = await client.query(
            `SELECT id FROM app.class_results
             WHERE session_id = $1 AND student_id = $2 AND status = 'ACTIVE'
             FOR UPDATE`,
            [sessionId, correction.student_id]
          );

          if (existingRes.rows.length > 0) {
            targetResultId = existingRes.rows[0].id;
            await client.query(
              `UPDATE app.class_results
               SET presence = 'PRESENT',
                   punctuality = $1,
                   effective_arrival_at = $2,
                   time_source = 'DECLARED_CORRECTION',
                   method = 'EXCEPTIONAL',
                   actor_id = $3,
                   version = version + 1,
                   updated_at = $4
               WHERE id = $5`,
              [punctuality, effectiveArrival, actorId, now, targetResultId]
            );
          } else {
            await client.query(
              `INSERT INTO app.class_results (
                 id, school_id, session_id, student_id, school_day,
                 presence, punctuality, justification, recorded_at,
                 effective_arrival_at, time_source, method, actor_id,
                 status, version, created_at, updated_at
               ) VALUES (
                 $1, $2, $3, $4, $5,
                 'PRESENT', $6, 'NONE', $7,
                 $8, 'DECLARED_CORRECTION', 'EXCEPTIONAL', $9,
                 'ACTIVE', 1, $7, $7
               )`,
              [
                targetResultId,
                schoolId,
                sessionId,
                correction.student_id,
                correction.school_day,
                punctuality,
                now,
                effectiveArrival,
                actorId,
              ]
            );
          }
        } else if (correction.type === 'JUSTIFICATION') {
          const existingRes = await client.query(
            `SELECT id FROM app.class_results
             WHERE session_id = $1 AND student_id = $2 AND status = 'ACTIVE'
             FOR UPDATE`,
            [sessionId, correction.student_id]
          );

          if (existingRes.rows.length > 0) {
            targetResultId = existingRes.rows[0].id;
            await client.query(
              `UPDATE app.class_results
               SET justification = 'JUSTIFIED',
                   actor_id = $1,
                   version = version + 1,
                   updated_at = $2
               WHERE id = $3`,
              [actorId, now, targetResultId]
            );
          } else {
            await client.query(
              `INSERT INTO app.class_results (
                 id, school_id, session_id, student_id, school_day,
                 presence, punctuality, justification, recorded_at,
                 time_source, method, actor_id, status, version, created_at, updated_at
               ) VALUES (
                 $1, $2, $3, $4, $5,
                 'ABSENT', 'UNDETERMINED', 'JUSTIFIED', $6,
                 'NONE', 'MANUAL', $7, 'ACTIVE', 1, $6, $6
               )`,
              [
                targetResultId,
                schoolId,
                sessionId,
                correction.student_id,
                correction.school_day,
                now,
                actorId,
              ]
            );
          }
        } else if (correction.type === 'WRONG_STUDENT') {
          // Invalidar registro activo del alumno incorrecto
          await client.query(
            `UPDATE app.class_results
             SET status = 'INVALIDATED',
                 presence = 'INVALIDATED',
                 observation = COALESCE(observation, '') || ' [Corregido por alumno equivocado: corrección ' || $1::text || ']',
                 actor_id = $2,
                 version = version + 1,
                 updated_at = $3
             WHERE session_id = $4 AND student_id = $5 AND status = 'ACTIVE'`,
            [correctionId, actorId, now, sessionId, correction.student_id]
          );

          const repStudentId = requestedChange.replacementStudentId;
          if (repStudentId) {
            const repRes = await client.query(
              `SELECT id FROM app.class_results WHERE session_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
              [sessionId, repStudentId]
            );
            if (repRes.rows.length === 0) {
              await client.query(
                `INSERT INTO app.class_results (
                   id, school_id, session_id, student_id, school_day,
                   presence, punctuality, justification, recorded_at,
                   effective_arrival_at, time_source, method, actor_id, status, version, created_at, updated_at
                 ) VALUES (
                   $1, $2, $3, $4, $5,
                   'PRESENT', $6, 'NONE', $7,
                   $7, 'DECLARED_CORRECTION', 'EXCEPTIONAL', $8, 'ACTIVE', 1, $7, $7
                 )`,
                [
                  targetResultId,
                  schoolId,
                  sessionId,
                  repStudentId,
                  correction.school_day,
                  requestedChange.punctuality || 'UNDETERMINED',
                  now,
                  actorId,
                ]
              );
            } else {
              targetResultId = repRes.rows[0].id;
            }
          }
        } else if (correction.type === 'TIME_CORRECTION') {
          const effectiveArrival = requestedChange.effectiveArrivalAt
            ? new Date(requestedChange.effectiveArrivalAt)
            : now;
          const punctuality = requestedChange.punctuality || 'UNDETERMINED';

          const existingRes = await client.query(
            `SELECT id FROM app.class_results
             WHERE session_id = $1 AND student_id = $2 AND status = 'ACTIVE'
             FOR UPDATE`,
            [sessionId, correction.student_id]
          );

          if (existingRes.rows.length > 0) {
            targetResultId = existingRes.rows[0].id;
            await client.query(
              `UPDATE app.class_results
               SET effective_arrival_at = $1,
                   time_source = 'DECLARED_CORRECTION',
                   punctuality = $2,
                   actor_id = $3,
                   version = version + 1,
                   updated_at = $4
               WHERE id = $5`,
              [effectiveArrival, punctuality, actorId, now, targetResultId]
            );
          }
        }

        // Emitir evento outbox normativo ClassroomAttendanceCorrected.v1
        const eventId = randomUUID();
        const correlationId = randomUUID();
        await client.query(
          `INSERT INTO app.outbox_events (
             event_id, event_type, schema_version, school_id, aggregate_type, aggregate_id, aggregate_version, correlation_id, payload, occurred_at
           ) VALUES ($1, 'ClassroomAttendanceCorrected.v1', 1, $2, 'CLASS_RESULT', $3, 1, $4, $5, $6)`,
          [
            eventId,
            schoolId,
            targetResultId,
            correlationId,
            JSON.stringify({
              studentId: correction.student_id,
              schoolDay: schoolDayStr,
              context: 'CLASS',
              sessionId,
              decidedBy: actorId,
              correctionId,
              type: correction.type,
            }),
            now,
          ]
        );

        // Auditar en app.audit_events
        await client.query(
          `INSERT INTO app.audit_events (
             school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
           ) VALUES ($1, $2, 'CLASSROOM_ATTENDANCE_CORRECTED', 'CLASS_RESULT', $3, gen_random_uuid(), $4, $5, $6)`,
          [
            schoolId,
            actorId,
            targetResultId,
            validated.reason.trim(),
            JSON.stringify({
              correctionId,
              studentId: correction.student_id,
              sessionId,
              type: correction.type,
            }),
            now,
          ]
        );
      }

      // 7. Actualizar la corrección a APPROVED o REJECTED
      await client.query(
        `UPDATE app.corrections
         SET status = $1,
             decided_by = $2,
             decided_at = $3,
             decision_reason = $4,
             version = $5,
             updated_at = $3
         WHERE id = $6`,
        [
          validated.decision,
          actorId,
          now,
          validated.reason.trim(),
          newVersion,
          correctionId,
        ]
      );

      // Auditar decisión de la corrección
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, $3, 'CORRECTION', $4, gen_random_uuid(), $5, $6, $7)`,
        [
          schoolId,
          actorId,
          validated.decision === 'APPROVED' ? 'CORRECTION_APPROVED' : 'CORRECTION_REJECTED',
          correctionId,
          validated.reason.trim(),
          JSON.stringify({
            context: correction.context,
            decision: validated.decision,
            expectedVersion: validated.expectedVersion,
          }),
          now,
        ]
      );

      await client.query('COMMIT');

      return {
        ...this.mapCorrectionRow(correction),
        status: validated.decision,
        decidedBy: actorId,
        decidedAt: now.toISOString(),
        decisionReason: validated.reason.trim(),
        version: newVersion,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Obtiene una corrección por su ID.
   */
  async getCorrection(
    actorId: string,
    schoolId: string,
    correctionId: string
  ): Promise<CorrectionView> {
    const res = await this.pool.query(
      `SELECT * FROM app.corrections WHERE id = $1 AND school_id = $2`,
      [correctionId, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Solicitud de corrección no encontrada');
    }

    return this.mapCorrectionRow(res.rows[0]);
  }

  /**
   * Retira una solicitud de corrección por parte del usuario solicitante (RF-COR-01).
   * Solo el solicitante original puede retirarla mientras permanezca en estado SUBMITTED.
   */
  async withdrawCorrection(
    actorId: string,
    schoolId: string,
    correctionId: string,
    input: VersionedReason
  ): Promise<{ ok: boolean }> {
    const validated = VersionedReasonSchema.parse(input);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const corrRes = await client.query(
        `SELECT * FROM app.corrections WHERE id = $1 AND school_id = $2 FOR UPDATE`,
        [correctionId, schoolId]
      );

      if (corrRes.rows.length === 0) {
        throw new NotFoundError('Solicitud de corrección no encontrada');
      }

      const correction = corrRes.rows[0];

      // 1. Autorización: solo el solicitante puede retirar
      if (correction.requested_by !== actorId) {
        throw new ForbiddenError('Solo el usuario solicitante puede retirar la solicitud de corrección');
      }

      // 2. Solo mientras esté SUBMITTED
      if (correction.status !== 'SUBMITTED') {
        throw new ConflictError(
          `La solicitud ya fue resuelta o retirada previamente (estado actual: ${correction.status})`
        );
      }

      // 3. Concurrencia optimista
      if (correction.version !== validated.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia al retirar la corrección: versión actual (${correction.version}) difiere de la esperada (${validated.expectedVersion})`
        );
      }

      const now = this.clock.now();
      const newVersion = correction.version + 1;

      await client.query(
        `UPDATE app.corrections
         SET status = 'WITHDRAWN',
             decision_reason = $1,
             version = $2,
             updated_at = $3
         WHERE id = $4`,
        [validated.reason.trim(), newVersion, now, correctionId]
      );

      // Auditar retiro
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'CORRECTION_WITHDRAWN', 'CORRECTION', $3, gen_random_uuid(), $4, $5, $6)`,
        [
          schoolId,
          actorId,
          correctionId,
          validated.reason.trim(),
          JSON.stringify({
            context: correction.context,
            previousVersion: correction.version,
            newVersion,
          }),
          now,
        ]
      );

      await client.query('COMMIT');
      return { ok: true };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Lista solicitudes de corrección con autorización por ámbito y filtros (RF-COR-01).
   * Devuelve CorrectionPage ({ items, nextCursor }).
   */
  async listCorrections(
    actorId: string,
    schoolId: string,
    query?: {
      context?: string;
      studentId?: string;
      sectionId?: string;
      status?: string;
      state?: string;
      cursor?: string;
      limit?: number;
    }
  ): Promise<CorrectionPage> {
    const today = this.clock.todaySchoolDay();

    // 1. Roles del actor
    const roleRes = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    const roles = roleRes.rows.map((r) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isTeacher = roles.includes('TEACHER');

    // 2. Verificar si es apoderado
    const guardRes = await this.pool.query(
      `SELECT gsl.student_id FROM app.guardians g
       JOIN app.guardian_student_links gsl ON gsl.guardian_id = g.id
       WHERE g.account_id = $1 AND gsl.status = 'ACTIVE'`,
      [actorId]
    );
    const isGuardian = guardRes.rows.length > 0;
    const guardianStudentIds = guardRes.rows.map((r) => r.student_id);

    if (!isAdmin && !isTeacher && !isGuardian) {
      throw new ForbiddenError('Acción restringida: el usuario no tiene permisos para consultar correcciones');
    }

    const conditions: string[] = ['c.school_id = $1'];
    const params: any[] = [schoolId];

    // 3. Filtro de ámbito de autorización
    if (isGuardian && !isAdmin && !isTeacher) {
      if (query?.studentId) {
        if (!guardianStudentIds.includes(query.studentId)) {
          throw new ForbiddenError('El apoderado no puede consultar correcciones de estudiantes no vinculados');
        }
        params.push(query.studentId);
        conditions.push(`c.student_id = $${params.length}`);
      } else {
        if (guardianStudentIds.length === 0) {
          params.push(actorId);
          conditions.push(`c.requested_by = $${params.length}`);
        } else {
          params.push(guardianStudentIds);
          params.push(actorId);
          conditions.push(`(c.student_id = ANY($${params.length - 1}) OR c.requested_by = $${params.length})`);
        }
      }
    } else if (isTeacher && !isAdmin) {
      if (query?.sectionId) {
        // Verificar que la sección esté asignada al docente
        const secRes = await this.pool.query(
          `SELECT 1 FROM app.section_staff_assignments
           WHERE account_id = $1 AND section_id = $2 AND status = 'ACTIVE'
             AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)`,
          [actorId, query.sectionId, today]
        );
        if (secRes.rows.length === 0) {
          throw new ForbiddenError('El docente no puede consultar correcciones de una sección que no tiene asignada');
        }
      }

      if (query?.studentId) {
        params.push(query.studentId);
        conditions.push(`c.student_id = $${params.length}`);
      }
    } else {
      // ADMIN
      if (query?.studentId) {
        params.push(query.studentId);
        conditions.push(`c.student_id = $${params.length}`);
      }
    }

    if (query?.context) {
      params.push(query.context);
      conditions.push(`c.context = $${params.length}`);
    }

    const statusFilter = query?.state || query?.status;
    if (statusFilter) {
      params.push(statusFilter);
      conditions.push(`c.status = $${params.length}`);
    }

    let joinEnrollment = '';
    if (query?.sectionId) {
      joinEnrollment = `JOIN app.enrollments enr ON enr.student_id = c.student_id AND enr.status = 'ACTIVE'`;
      params.push(query.sectionId);
      conditions.push(`enr.section_id = $${params.length}`);
    }

    if (query?.cursor) {
      try {
        const cursorDate = new Date(query.cursor);
        if (!isNaN(cursorDate.getTime())) {
          params.push(cursorDate);
          conditions.push(`c.requested_at < $${params.length}`);
        }
      } catch {
        // Ignorar cursor mal formado
      }
    }

    const limit = Math.min(Math.max(query?.limit || 50, 1), 100);
    params.push(limit + 1);

    const res = await this.pool.query(
      `SELECT c.* FROM app.corrections c
       ${joinEnrollment}
       WHERE ${conditions.join(' AND ')}
       ORDER BY c.requested_at DESC, c.id DESC
       LIMIT $${params.length}`,
      params
    );

    let nextCursor: string | null = null;
    let rows = res.rows;
    if (rows.length > limit) {
      rows = rows.slice(0, limit);
      const lastRow = rows[rows.length - 1];
      nextCursor = new Date(lastRow.requested_at).toISOString();
    }

    return {
      items: rows.map((r) => this.mapCorrectionRow(r)),
      nextCursor,
    };
  }
}

