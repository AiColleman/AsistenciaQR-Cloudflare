import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import { GateService } from '../gate/gate_service.js';
import {
  CorrectionInputSchema,
  CorrectionInput,
  DecisionInputSchema,
  DecisionInput,
  CorrectionView,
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
   * Verifica los permisos del solicitante de una corrección.
   */
  private async assertRequester(
    actorId: string,
    schoolId: string,
    context: 'GATE' | 'CLASS',
    studentId: string
  ): Promise<void> {
    const today = this.clock.todaySchoolDay();

    // 1. Roles del personal (ADMIN, CONTROL_STAFF, TEACHER)
    const staffRes = await this.pool.query(
      `SELECT role FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role IN ('ADMIN', 'CONTROL_STAFF', 'TEACHER')
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    if (staffRes.rows.length > 0) {
      return;
    }

    // 2. Apoderado: solo puede solicitar sobre su propio estudiante vinculado
    const guardRes = await this.pool.query(
      `SELECT gs.relationship
       FROM app.guardian_students gs
       JOIN app.guardians g ON g.id = gs.guardian_id
       WHERE g.account_id = $1
         AND gs.student_id = $2
         AND gs.status = 'ACTIVE'`,
      [actorId, studentId]
    );

    if (guardRes.rows.length > 0) {
      return;
    }

    throw new ForbiddenError(
      'Acción restringida: el usuario no tiene permisos para solicitar correcciones sobre este estudiante'
    );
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
    await this.assertRequester(actorId, schoolId, validated.context, validated.studentId);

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

    return {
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
      if (correction.context === 'GATE') {
        // En contexto GATE, solo ADMIN puede decidir
        const today = this.clock.todaySchoolDay();
        const roleRes = await client.query(
          `SELECT role FROM app.account_roles
           WHERE account_id = $1
             AND school_id = $2
             AND role = 'ADMIN'
             AND valid_from <= $3
             AND (valid_to IS NULL OR valid_to >= $3)`,
          [actorId, schoolId, today]
        );

        if (roleRes.rows.length === 0) {
          throw new ForbiddenError(
            'Acción restringida: solo un administrador vigente de la institución puede decidir correcciones en el contexto de puerta'
          );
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

        // Emitir evento outbox
        const eventId = randomUUID();
        const correlationId = randomUUID();
        await client.query(
          `INSERT INTO app.outbox_events (
             event_id, event_type, schema_version, school_id, aggregate_type, aggregate_id, aggregate_version, correlation_id, payload, occurred_at
           ) VALUES ($1, 'GateEntryExceptionalApproved.v1', 1, $2, 'GATE_ENTRY', $3, 1, $4, $5, $6)`,
          [
            eventId,
            schoolId,
            entryId,
            correlationId,
            JSON.stringify({
              entryId,
              schoolId,
              gateDayId,
              studentId: correction.student_id,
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
   * Lista solicitudes de corrección con filtros opcionales.
   */
  async listCorrections(
    actorId: string,
    schoolId: string,
    query?: { context?: string; studentId?: string; status?: string; limit?: number }
  ): Promise<CorrectionView[]> {
    const conditions: string[] = ['school_id = $1'];
    const params: any[] = [schoolId];

    if (query?.context) {
      params.push(query.context);
      conditions.push(`context = $${params.length}`);
    }

    if (query?.studentId) {
      params.push(query.studentId);
      conditions.push(`student_id = $${params.length}`);
    }

    if (query?.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }

    const limit = Math.min(Math.max(query?.limit || 50, 1), 100);
    params.push(limit);

    const res = await this.pool.query(
      `SELECT * FROM app.corrections
       WHERE ${conditions.join(' AND ')}
       ORDER BY requested_at DESC
       LIMIT $${params.length}`,
      params
    );

    return res.rows.map((r) => this.mapCorrectionRow(r));
  }
}
