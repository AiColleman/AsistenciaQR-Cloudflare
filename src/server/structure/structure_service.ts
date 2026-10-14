import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import {
  SchoolConfig,
  SchoolConfigInput,
  SchoolConfigInputSchema,
  Year,
  YearInput,
  YearInputSchema,
  YearPatch,
  YearPatchSchema,
  YearPage,
  StructureInput,
  StructureInputSchema,
  StructureItem,
  StructureItemPage,
  StructurePatch,
  StructurePatchSchema,
  StructureKindEnum,
  RoomAssignment,
  RoomAssignmentInput,
  RoomAssignmentInputSchema,
  Schedule,
  ScheduleInput,
  ScheduleInputSchema,
  ScheduleSupersedeInput,
  ScheduleSupersedeInputSchema,
  SchedulePage,
  ScheduleContext,
  ScheduleScopeType,
} from '../contracts/dtos/structure.js';
import { VersionedReason, VersionedReasonSchema } from '../contracts/dtos/common.js';
import { Ack } from '../contracts/dtos/auth.js';
import {
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../contracts/errors.js';

export class StructureService {
  private pool: Pool;
  private clock: Clock;
  private authService: AuthService;

  constructor(pool: Pool, clock: Clock, authService: AuthService) {
    this.pool = pool;
    this.clock = clock;
    this.authService = authService;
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar la estructura');
    }
  }

  /**
   * Operación GET /school/config (RF-SCH-01).
   */
  async getConfig(actorId: string, schoolId: string): Promise<SchoolConfig> {
    const res = await this.pool.query(
      `SELECT id, name, timezone, support_contact, version
       FROM app.schools
       WHERE id = $1`,
      [schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Escuela no encontrada');
    }

    const row = res.rows[0];
    return {
      name: row.name,
      timezone: 'America/Lima',
      supportContact: row.support_contact || 'soporte@colegio.edu.pe',
      version: Number(row.version),
    };
  }

  /**
   * Operación PATCH /school/config (RF-SCH-01).
   * Requiere rol ADMIN y autenticación reforzada ADMIN_MFA.
   */
  async updateConfig(
    actorId: string,
    schoolId: string,
    rawInput: SchoolConfigInput,
    sessionToken?: string,
    correlationId?: string
  ): Promise<SchoolConfig> {
    const input = SchoolConfigInputSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    // Salvaguarda ADMIN_MFA: la mutación de configuración escolar exige sesión con segundo factor verificado
    if (!sessionToken) {
      throw new ForbiddenError('Modificación de configuración institucional requiere segundo factor verificado (MFA)');
    }
    const tokenPayload = this.authService.parseSessionToken(sessionToken);
    if (!tokenPayload || !tokenPayload.mfaVerified) {
      throw new ForbiddenError('Modificación de configuración institucional requiere segundo factor verificado (MFA)');
    }

    const current = await this.pool.query(
      `SELECT id, name, support_contact, version FROM app.schools WHERE id = $1`,
      [schoolId]
    );
    if (current.rows.length === 0) {
      throw new NotFoundError('Escuela no encontrada');
    }

    const currentSchool = current.rows[0];
    if (Number(currentSchool.version) !== input.expectedVersion) {
      throw new ConflictError(
        `Versión de configuración desactualizada. Esperada: ${input.expectedVersion}, actual: ${currentSchool.version}`
      );
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const updRes = await client.query(
        `UPDATE app.schools
         SET name = $1,
             support_contact = $2,
             version = version + 1,
             updated_at = NOW()
         WHERE id = $3
         RETURNING name, timezone, support_contact, version`,
        [input.name, input.supportContact, schoolId]
      );
      const row = updRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'SCHOOL_CONFIG_UPDATED', 'SCHOOL', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          schoolId,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({ name: row.name, supportContact: row.support_contact }),
        ]
      );

      await client.query('COMMIT');
      return {
        name: row.name,
        timezone: 'America/Lima',
        supportContact: row.support_contact,
        version: Number(row.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /academic-years (RF-SCH-01).
   */
  async createYear(
    actorId: string,
    schoolId: string,
    rawInput: YearInput,
    correlationId?: string
  ): Promise<Year> {
    const input = YearInputSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    // Comprobar año duplicado en la misma escuela
    const existing = await this.pool.query(
      `SELECT 1 FROM app.academic_years WHERE school_id = $1 AND name = $2`,
      [schoolId, input.name]
    );
    if (existing.rows.length > 0) {
      throw new ConflictError(`Ya existe un año lectivo con el nombre '${input.name}' en esta institución`);
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `INSERT INTO app.academic_years (school_id, name, start_date, end_date, status, version)
         VALUES ($1, $2, $3, $4, 'OPEN', 1)
         RETURNING id, name, start_date, end_date, status, version`,
        [schoolId, input.name, input.startDate, input.endDate]
      );
      const row = res.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'ACADEMIC_YEAR_CREATED', 'ACADEMIC_YEAR', $3, $4, 'Creación de año lectivo', $5)`,
        [
          schoolId,
          actorId,
          row.id,
          correlationId || randomUUID(),
          JSON.stringify({ name: row.name, startDate: row.start_date, endDate: row.end_date }),
        ]
      );

      await client.query('COMMIT');
      return {
        id: row.id,
        name: row.name,
        startDate: new Date(row.start_date).toISOString().slice(0, 10),
        endDate: new Date(row.end_date).toISOString().slice(0, 10),
        status: 'OPEN',
        version: Number(row.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación GET /academic-years (RF-SCH-01).
   */
  async listYears(actorId: string, schoolId: string, cursor?: string, limit: number = 50): Promise<YearPage> {
    const res = await this.pool.query(
      `SELECT id, name, start_date, end_date, status, version
       FROM app.academic_years
       WHERE school_id = $1
       ORDER BY start_date DESC
       LIMIT $2`,
      [schoolId, limit]
    );

    const items: Year[] = res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      startDate: new Date(row.start_date).toISOString().slice(0, 10),
      endDate: new Date(row.end_date).toISOString().slice(0, 10),
      status: row.status === 'ACTIVE' ? 'OPEN' : row.status,
      version: Number(row.version),
    }));

    return {
      items,
      nextCursor: null,
    };
  }

  /**
   * Operación PATCH /academic-years/{id} (RF-SCH-01).
   */
  async updateYear(
    actorId: string,
    schoolId: string,
    yearId: string,
    rawInput: YearPatch,
    correlationId?: string
  ): Promise<Year> {
    const input = YearPatchSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    const currentRes = await this.pool.query(
      `SELECT id, name, start_date, end_date, status, version
       FROM app.academic_years
       WHERE id = $1 AND school_id = $2`,
      [yearId, schoolId]
    );
    if (currentRes.rows.length === 0) {
      throw new NotFoundError('Año lectivo no encontrado');
    }

    const current = currentRes.rows[0];
    if (Number(current.version) !== input.expectedVersion) {
      throw new ConflictError(
        `Versión de año lectivo desactualizada. Esperada: ${input.expectedVersion}, actual: ${current.version}`
      );
    }

    const nameToSet = input.name ?? current.name;
    const startDateToSet = input.startDate ?? current.start_date;
    const endDateToSet = input.endDate ?? current.end_date;
    const statusToSet = input.status ?? current.status;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const updRes = await client.query(
        `UPDATE app.academic_years
         SET name = $1,
             start_date = $2,
             end_date = $3,
             status = $4,
             version = version + 1
         WHERE id = $5 AND school_id = $6
         RETURNING id, name, start_date, end_date, status, version`,
        [nameToSet, startDateToSet, endDateToSet, statusToSet, yearId, schoolId]
      );
      const row = updRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'ACADEMIC_YEAR_UPDATED', 'ACADEMIC_YEAR', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          yearId,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({ name: row.name, status: row.status }),
        ]
      );

      await client.query('COMMIT');
      return {
        id: row.id,
        name: row.name,
        startDate: new Date(row.start_date).toISOString().slice(0, 10),
        endDate: new Date(row.end_date).toISOString().slice(0, 10),
        status: row.status === 'ACTIVE' ? 'OPEN' : row.status,
        version: Number(row.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /structure (RF-SCH-01, RF-SCH-02).
   */
  async createStructure(
    actorId: string,
    schoolId: string,
    rawInput: StructureInput,
    correlationId?: string
  ): Promise<StructureItem> {
    const input = StructureInputSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      let createdItem: StructureItem;

      switch (input.kind) {
        case 'LEVEL': {
          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const check = await client.query(
            `SELECT 1 FROM app.levels WHERE school_id = $1 AND code = $2`,
            [schoolId, code]
          );
          if (check.rows.length > 0) {
            throw new ConflictError(`El nivel con código '${code}' ya existe en la institución`);
          }

          const res = await client.query(
            `INSERT INTO app.levels (school_id, code, name, version)
             VALUES ($1, $2, $3, 1)
             RETURNING id, code, name, version`,
            [schoolId, code, input.name]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'LEVEL',
            name: row.name,
            parentId: null,
            code: row.code,
            version: Number(row.version),
          };
          break;
        }

        case 'GRADE': {
          if (!input.levelId) {
            throw new ValidationError('levelId es requerido para crear un grado');
          }
          const levelCheck = await client.query(
            `SELECT id FROM app.levels WHERE id = $1 AND school_id = $2`,
            [input.levelId, schoolId]
          );
          if (levelCheck.rows.length === 0) {
            throw new NotFoundError('Nivel educativo no encontrado');
          }

          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const check = await client.query(
            `SELECT 1 FROM app.grades WHERE level_id = $1 AND code = $2`,
            [input.levelId, code]
          );
          if (check.rows.length > 0) {
            throw new ConflictError(`El grado con código '${code}' ya existe en este nivel`);
          }

          const res = await client.query(
            `INSERT INTO app.grades (school_id, level_id, code, name, version)
             VALUES ($1, $2, $3, $4, 1)
             RETURNING id, level_id, code, name, version`,
            [schoolId, input.levelId, code, input.name]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'GRADE',
            name: row.name,
            parentId: row.level_id,
            code: row.code,
            version: Number(row.version),
          };
          break;
        }

        case 'SHIFT': {
          if (!input.levelId) {
            throw new ValidationError('levelId es requerido para crear un turno');
          }
          const levelCheck = await client.query(
            `SELECT id FROM app.levels WHERE id = $1 AND school_id = $2`,
            [input.levelId, schoolId]
          );
          if (levelCheck.rows.length === 0) {
            throw new NotFoundError('Nivel educativo no encontrado');
          }

          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const check = await client.query(
            `SELECT 1 FROM app.shifts WHERE level_id = $1 AND code = $2`,
            [input.levelId, code]
          );
          if (check.rows.length > 0) {
            throw new ConflictError(`El turno con código '${code}' ya existe en este nivel`);
          }

          const res = await client.query(
            `INSERT INTO app.shifts (school_id, level_id, code, name, version)
             VALUES ($1, $2, $3, $4, 1)
             RETURNING id, level_id, code, name, version`,
            [schoolId, input.levelId, code, input.name]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'SHIFT',
            name: row.name,
            parentId: row.level_id,
            code: row.code,
            version: Number(row.version),
          };
          break;
        }

        case 'SECTION': {
          if (!input.academicYearId || !input.gradeId || !input.shiftId) {
            throw new ValidationError('academicYearId, gradeId y shiftId son obligatorios para crear una sección');
          }

          // Verificar año
          const yearCheck = await client.query(
            `SELECT id FROM app.academic_years WHERE id = $1 AND school_id = $2`,
            [input.academicYearId, schoolId]
          );
          if (yearCheck.rows.length === 0) {
            throw new NotFoundError('Año lectivo no encontrado');
          }

          // Verificar grado y turno, y verificar que sus niveles educativos coincidan (Catálogos separados!)
          const gradeRes = await client.query(
            `SELECT id, level_id FROM app.grades WHERE id = $1 AND school_id = $2`,
            [input.gradeId, schoolId]
          );
          if (gradeRes.rows.length === 0) {
            throw new NotFoundError('Grado no encontrado');
          }

          const shiftRes = await client.query(
            `SELECT id, level_id FROM app.shifts WHERE id = $1 AND school_id = $2`,
            [input.shiftId, schoolId]
          );
          if (shiftRes.rows.length === 0) {
            throw new NotFoundError('Turno no encontrado');
          }

          const gradeLevelId = gradeRes.rows[0].level_id;
          const shiftLevelId = shiftRes.rows[0].level_id;

          if (gradeLevelId !== shiftLevelId) {
            throw new ValidationError(
              'Incompatibilidad de catálogo: el turno asignado no pertenece al mismo nivel educativo que el grado'
            );
          }

          // Verificar que no exista sección duplicada en el mismo año y grado
          const dupCheck = await client.query(
            `SELECT 1 FROM app.sections
             WHERE academic_year_id = $1 AND grade_id = $2 AND name = $3`,
            [input.academicYearId, input.gradeId, input.name]
          );
          if (dupCheck.rows.length > 0) {
            throw new ConflictError(
              `Ya existe una sección con el nombre '${input.name}' en este grado y año lectivo`
            );
          }

          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const res = await client.query(
            `INSERT INTO app.sections (school_id, academic_year_id, grade_id, shift_id, name, code, active, version)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE, 1)
             RETURNING id, grade_id, name, code, active, version`,
            [schoolId, input.academicYearId, input.gradeId, input.shiftId, input.name, code]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'SECTION',
            name: row.name,
            parentId: row.grade_id,
            code: row.code,
            active: row.active,
            version: Number(row.version),
          };
          break;
        }

        case 'ROOM': {
          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const check = await client.query(
            `SELECT 1 FROM app.physical_rooms WHERE school_id = $1 AND code = $2`,
            [schoolId, code]
          );
          if (check.rows.length > 0) {
            throw new ConflictError(`El aula física con código '${code}' ya existe`);
          }

          const res = await client.query(
            `INSERT INTO app.physical_rooms (school_id, code, name, active, version)
             VALUES ($1, $2, $3, TRUE, 1)
             RETURNING id, code, name, active, version`,
            [schoolId, code, input.name]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'ROOM',
            name: row.name,
            parentId: null,
            code: row.code,
            active: row.active,
            version: Number(row.version),
          };
          break;
        }

        case 'GATE_POINT': {
          const code = input.code || input.name.toUpperCase().replace(/\s+/g, '_');
          const check = await client.query(
            `SELECT 1 FROM app.gate_points WHERE school_id = $1 AND code = $2`,
            [schoolId, code]
          );
          if (check.rows.length > 0) {
            throw new ConflictError(`El punto de puerta con código '${code}' ya existe`);
          }

          const res = await client.query(
            `INSERT INTO app.gate_points (school_id, code, name, active, version)
             VALUES ($1, $2, $3, TRUE, 1)
             RETURNING id, code, name, active, version`,
            [schoolId, code, input.name]
          );
          const row = res.rows[0];
          createdItem = {
            id: row.id,
            kind: 'GATE_POINT',
            name: row.name,
            parentId: null,
            code: row.code,
            active: row.active,
            version: Number(row.version),
          };
          break;
        }

        default:
          throw new ValidationError('Tipo de estructura no reconocido');
      }

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STRUCTURE_ITEM_CREATED', $3, $4, $5, 'Creación de elemento de estructura escolar', $6)`,
        [
          schoolId,
          actorId,
          input.kind,
          createdItem.id,
          correlationId || randomUUID(),
          JSON.stringify({ name: createdItem.name, code: createdItem.code }),
        ]
      );

      await client.query('COMMIT');
      return createdItem;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación GET /structure (RF-SCH-01).
   */
  async listStructure(
    actorId: string,
    schoolId: string,
    query?: { kind?: StructureKindEnum; academicYearId?: string; cursor?: string; limit?: number }
  ): Promise<StructureItemPage> {
    const limit = query?.limit || 50;

    if (query?.kind === 'SECTION') {
      let sql = `SELECT id, name, grade_id, code, active, version FROM app.sections WHERE school_id = $1`;
      const params: any[] = [schoolId];
      if (query.academicYearId) {
        params.push(query.academicYearId);
        sql += ` AND academic_year_id = $2`;
      }
      params.push(limit);
      sql += ` ORDER BY name ASC LIMIT $${params.length}`;

      const res = await this.pool.query(sql, params);
      return {
        items: res.rows.map((r) => ({
          id: r.id,
          kind: 'SECTION',
          name: r.name,
          parentId: r.grade_id,
          code: r.code,
          active: r.active,
          version: Number(r.version),
        })),
        nextCursor: null,
      };
    }

    if (query?.kind === 'LEVEL') {
      const res = await this.pool.query(
        `SELECT id, name, code, version FROM app.levels WHERE school_id = $1 ORDER BY name ASC LIMIT $2`,
        [schoolId, limit]
      );
      return {
        items: res.rows.map((r) => ({
          id: r.id,
          kind: 'LEVEL',
          name: r.name,
          parentId: null,
          code: r.code,
          version: Number(r.version),
        })),
        nextCursor: null,
      };
    }

    if (query?.kind === 'GRADE') {
      const res = await this.pool.query(
        `SELECT id, name, level_id, code, version FROM app.grades WHERE school_id = $1 ORDER BY name ASC LIMIT $2`,
        [schoolId, limit]
      );
      return {
        items: res.rows.map((r) => ({
          id: r.id,
          kind: 'GRADE',
          name: r.name,
          parentId: r.level_id,
          code: r.code,
          version: Number(r.version),
        })),
        nextCursor: null,
      };
    }

    if (query?.kind === 'SHIFT') {
      const res = await this.pool.query(
        `SELECT id, name, level_id, code, version FROM app.shifts WHERE school_id = $1 ORDER BY name ASC LIMIT $2`,
        [schoolId, limit]
      );
      return {
        items: res.rows.map((r) => ({
          id: r.id,
          kind: 'SHIFT',
          name: r.name,
          parentId: r.level_id,
          code: r.code,
          version: Number(r.version),
        })),
        nextCursor: null,
      };
    }

    // Default: secciones
    const res = await this.pool.query(
      `SELECT id, name, grade_id, code, active, version FROM app.sections WHERE school_id = $1 ORDER BY name ASC LIMIT $2`,
      [schoolId, limit]
    );
    return {
      items: res.rows.map((r) => ({
        id: r.id,
        kind: 'SECTION',
        name: r.name,
        parentId: r.grade_id,
        code: r.code,
        active: r.active,
        version: Number(r.version),
      })),
      nextCursor: null,
    };
  }

  /**
   * Operación PATCH /structure/{id} (RF-SCH-01).
   */
  async updateStructure(
    actorId: string,
    schoolId: string,
    structureId: string,
    rawInput: StructurePatch,
    correlationId?: string
  ): Promise<StructureItem> {
    const input = StructurePatchSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    // Buscar en secciones primero
    const secRes = await this.pool.query(
      `SELECT id, name, grade_id, code, active, version FROM app.sections WHERE id = $1 AND school_id = $2`,
      [structureId, schoolId]
    );

    if (secRes.rows.length > 0) {
      const sec = secRes.rows[0];
      if (Number(sec.version) !== input.expectedVersion) {
        throw new ConflictError(
          `Versión de sección desactualizada. Esperada: ${input.expectedVersion}, actual: ${sec.version}`
        );
      }

      const nameToSet = input.name ?? sec.name;
      const activeToSet = input.active !== undefined ? input.active : sec.active;

      const upd = await this.pool.query(
        `UPDATE app.sections
         SET name = $1,
             active = $2,
             version = version + 1
         WHERE id = $3 AND school_id = $4
         RETURNING id, name, grade_id, code, active, version`,
        [nameToSet, activeToSet, structureId, schoolId]
      );
      const row = upd.rows[0];

      await this.pool.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STRUCTURE_SECTION_UPDATED', 'SECTION', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          structureId,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({ name: row.name, active: row.active }),
        ]
      );

      return {
        id: row.id,
        kind: 'SECTION',
        name: row.name,
        parentId: row.grade_id,
        code: row.code,
        active: row.active,
        version: Number(row.version),
      };
    }

    throw new NotFoundError('Elemento de estructura no encontrado');
  }

  /**
   * Operación POST /room-assignments (RF-SCH-02).
   * Asigna un aula física a una sección por turno y vigencia.
   */
  async assignRoom(
    actorId: string,
    schoolId: string,
    rawInput: RoomAssignmentInput,
    correlationId?: string
  ): Promise<RoomAssignment> {
    const input = RoomAssignmentInputSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    // 1. Validar que la sección exista y que su turno coincida con input.shiftId
    const secRes = await this.pool.query(
      `SELECT id, shift_id FROM app.sections WHERE id = $1 AND school_id = $2`,
      [input.sectionId, schoolId]
    );
    if (secRes.rows.length === 0) {
      throw new NotFoundError('Sección no encontrada');
    }
    const section = secRes.rows[0];
    if (section.shift_id !== input.shiftId) {
      throw new ValidationError(
        'Incompatibilidad de turno: el turno especificado no coincide con el turno de la sección'
      );
    }

    // 2. Validar que el salón exista
    const roomRes = await this.pool.query(
      `SELECT id FROM app.physical_rooms WHERE id = $1 AND school_id = $2`,
      [input.roomId, schoolId]
    );
    if (roomRes.rows.length === 0) {
      throw new NotFoundError('Aula física no encontrada');
    }

    // 3. Validar solapamiento: el mismo salón no puede ser ocupado en el mismo turno durante fechas solapadas
    const overlapSql = `
      SELECT id FROM app.room_assignments
      WHERE school_id = $1
        AND room_id = $2
        AND shift_id = $3
        AND ended_at IS NULL
        AND valid_from <= COALESCE($5::date, '9999-12-31'::date)
        AND COALESCE(valid_to, '9999-12-31'::date) >= $4::date
    `;
    const overlapRes = await this.pool.query(overlapSql, [
      schoolId,
      input.roomId,
      input.shiftId,
      input.validFrom,
      input.validTo,
    ]);

    if (overlapRes.rows.length > 0) {
      throw new ConflictError(
        'Conflicto de asignación: el salón físico ya se encuentra asignado a otra sección en el mismo turno y rango de fechas'
      );
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `INSERT INTO app.room_assignments (
           school_id, section_id, room_id, shift_id, valid_from, valid_to, version
         ) VALUES ($1, $2, $3, $4, $5, $6, 1)
         RETURNING id, section_id, room_id, shift_id, valid_from, valid_to, version`,
        [schoolId, input.sectionId, input.roomId, input.shiftId, input.validFrom, input.validTo]
      );
      const row = res.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'ROOM_ASSIGNED', 'ROOM_ASSIGNMENT', $3, $4, 'Asignación de aula física a sección', $5)`,
        [
          schoolId,
          actorId,
          row.id,
          correlationId || randomUUID(),
          JSON.stringify({ sectionId: row.section_id, roomId: row.room_id, shiftId: row.shift_id }),
        ]
      );

      await client.query('COMMIT');
      return {
        id: row.id,
        sectionId: row.section_id,
        roomId: row.room_id,
        shiftId: row.shift_id,
        validFrom: new Date(row.valid_from).toISOString().slice(0, 10),
        validTo: row.valid_to ? new Date(row.valid_to).toISOString().slice(0, 10) : null,
        version: Number(row.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /room-assignments/{id}/end (RF-SCH-02).
   * Finaliza una asignación de aula física con control optimista de versión.
   */
  async endRoomAssignment(
    actorId: string,
    schoolId: string,
    assignmentId: string,
    rawInput: VersionedReason,
    correlationId?: string
  ): Promise<Ack> {
    const input = VersionedReasonSchema.parse(rawInput);
    await this.assertAdmin(actorId, schoolId);

    const assignRes = await this.pool.query(
      `SELECT id, version, ended_at FROM app.room_assignments WHERE id = $1 AND school_id = $2`,
      [assignmentId, schoolId]
    );
    if (assignRes.rows.length === 0) {
      throw new NotFoundError('Asignación de aula no encontrada');
    }

    const current = assignRes.rows[0];
    if (current.ended_at) {
      throw new ConflictError('La asignación de aula ya fue finalizada previamente');
    }
    if (Number(current.version) !== input.expectedVersion) {
      throw new ConflictError(
        `Versión de asignación desactualizada. Esperada: ${input.expectedVersion}, actual: ${current.version}`
      );
    }

    const today = this.clock.todaySchoolDay();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `UPDATE app.room_assignments
         SET ended_at = $1,
             valid_to = LEAST(COALESCE(valid_to, $2::date), $2::date),
             version = version + 1
         WHERE id = $3 AND school_id = $4`,
        [this.clock.now(), today, assignmentId, schoolId]
      );

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'ROOM_ASSIGNMENT_ENDED', 'ROOM_ASSIGNMENT', $3, $4, $5, '{}')`,
        [schoolId, actorId, assignmentId, correlationId || randomUUID(), input.reason]
      );

      await client.query('COMMIT');
      return { status: 'OK' };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /schedules (RF-SCH-03).
   * Crea un nuevo horario independiente para puerta (GATE) o aula (CLASS).
   */
  async createSchedule(
    actorId: string,
    schoolId: string,
    rawInput: ScheduleInput,
    correlationId?: string
  ): Promise<Schedule> {
    const parsed = ScheduleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
    }
    const input = parsed.data;
    await this.assertAdmin(actorId, schoolId);

    // Validar existencia del scope en la escuela
    if (input.context === 'GATE') {
      const shiftCheck = await this.pool.query(
        `SELECT id FROM app.shifts WHERE id = $1 AND school_id = $2`,
        [input.scopeId, schoolId]
      );
      if (shiftCheck.rows.length === 0) {
        throw new NotFoundError('Turno no encontrado');
      }
    } else if (input.context === 'CLASS') {
      const sectionCheck = await this.pool.query(
        `SELECT id FROM app.sections WHERE id = $1 AND school_id = $2`,
        [input.scopeId, schoolId]
      );
      if (sectionCheck.rows.length === 0) {
        throw new NotFoundError('Sección no encontrada');
      }
    }

    const normTime = (t: string) => (t.length === 5 ? `${t}:00` : t);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `INSERT INTO app.schedules (
           school_id, context, scope_type, scope_id, effective_from, effective_to,
           open_time, late_from, close_time, punctuality_mode, status, version
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE', 1)
         RETURNING id, school_id, context, scope_type, scope_id, effective_from, effective_to,
                   open_time, late_from, close_time, punctuality_mode, status, version, created_at`,
        [
          schoolId,
          input.context,
          input.scopeType,
          input.scopeId,
          input.effectiveFrom,
          input.effectiveTo ?? null,
          normTime(input.openTime),
          normTime(input.lateFrom),
          normTime(input.closeTime),
          input.punctualityMode,
        ]
      );
      const row = res.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'SCHEDULE_CREATED', 'SCHEDULE', $3, $4, 'Creación de horario versionado', $5)`,
        [
          schoolId,
          actorId,
          row.id,
          correlationId || randomUUID(),
          JSON.stringify({ context: row.context, scopeType: row.scope_type, scopeId: row.scope_id }),
        ]
      );

      await client.query('COMMIT');
      return this.mapScheduleRow(row);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación GET /schedules/{id} (RF-SCH-03).
   * Obtiene un horario por ID.
   */
  async getSchedule(actorId: string, schoolId: string, scheduleId: string): Promise<Schedule> {
    const roleCheck = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    if (roleCheck.rows.length === 0) {
      throw new ForbiddenError('El usuario no pertenece a la escuela');
    }

    const res = await this.pool.query(
      `SELECT * FROM app.schedules WHERE id = $1 AND school_id = $2`,
      [scheduleId, schoolId]
    );
    if (res.rows.length === 0) {
      throw new NotFoundError('Horario no encontrado');
    }
    return this.mapScheduleRow(res.rows[0]);
  }

  /**
   * Operación GET /schedules (RF-SCH-03).
   * Lista horarios con filtros opcionales por context, scopeType, scopeId y status.
   */
  async listSchedules(
    actorId: string,
    schoolId: string,
    filter?: {
      context?: ScheduleContext;
      scopeType?: ScheduleScopeType;
      scopeId?: string;
      activeOnly?: boolean;
    }
  ): Promise<SchedulePage> {
    const roleCheck = await this.pool.query(
      `SELECT role FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
      [actorId, schoolId]
    );
    if (roleCheck.rows.length === 0) {
      throw new ForbiddenError('El usuario no pertenece a la escuela');
    }

    const conditions: string[] = ['school_id = $1'];
    const params: any[] = [schoolId];

    if (filter?.context) {
      params.push(filter.context);
      conditions.push(`context = $${params.length}`);
    }
    if (filter?.scopeType) {
      params.push(filter.scopeType);
      conditions.push(`scope_type = $${params.length}`);
    }
    if (filter?.scopeId) {
      params.push(filter.scopeId);
      conditions.push(`scope_id = $${params.length}`);
    }
    if (filter?.activeOnly) {
      conditions.push(`status = 'ACTIVE'`);
    }

    const sql = `SELECT * FROM app.schedules WHERE ${conditions.join(' AND ')} ORDER BY created_at ASC`;
    const res = await this.pool.query(sql, params);
    return {
      items: res.rows.map((r) => this.mapScheduleRow(r)),
      nextCursor: null,
    };
  }

  /**
   * Operación POST /schedules/{id}/supersede (RF-SCH-03).
   * Reemplaza un horario hacia una fecha futura incrementando su versión,
   * cerrando el horario anterior un día antes sin alterar la historia pasada.
   */
  async supersedeSchedule(
    actorId: string,
    schoolId: string,
    scheduleId: string,
    rawInput: ScheduleSupersedeInput,
    correlationId?: string
  ): Promise<Schedule> {
    const parsed = ScheduleSupersedeInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.errors.map((e) => e.message).join(', '));
    }
    const input = parsed.data;
    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const currentRes = await client.query(
        `SELECT * FROM app.schedules WHERE id = $1 AND school_id = $2 FOR UPDATE`,
        [scheduleId, schoolId]
      );
      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Horario no encontrado');
      }
      const current = currentRes.rows[0];

      if (Number(current.version) !== input.expectedVersion) {
        throw new ConflictError(
          `Versión de horario desactualizada. Esperada: ${input.expectedVersion}, actual: ${current.version}`
        );
      }

      const currentEffectiveFrom =
        typeof current.effective_from === 'string'
          ? current.effective_from.slice(0, 10)
          : new Date(current.effective_from).toISOString().slice(0, 10);

      if (input.effectiveFrom <= currentEffectiveFrom) {
        throw new ValidationError(
          `El nuevo horario debe entrar en vigencia en una fecha posterior al inicio del horario actual (${currentEffectiveFrom})`
        );
      }

      // 1. Cerrar el horario anterior fijando effective_to en un día antes y status SUPERSEDED
      await client.query(
        `UPDATE app.schedules
         SET effective_to = ($1::date - INTERVAL '1 day')::date,
             status = 'SUPERSEDED'
         WHERE id = $2`,
        [input.effectiveFrom, scheduleId]
      );

      // 2. Insertar el nuevo horario con version = current.version + 1
      const normTime = (t: string) => (t.length === 5 ? `${t}:00` : t);
      const newVersion = Number(current.version) + 1;
      const insertRes = await client.query(
        `INSERT INTO app.schedules (
           school_id, context, scope_type, scope_id, effective_from, effective_to,
           open_time, late_from, close_time, punctuality_mode, status, version
         ) VALUES ($1, $2, $3, $4, $5, NULL, $6, $7, $8, $9, 'ACTIVE', $10)
         RETURNING id, school_id, context, scope_type, scope_id, effective_from, effective_to,
                   open_time, late_from, close_time, punctuality_mode, status, version, created_at`,
        [
          schoolId,
          current.context,
          current.scope_type,
          current.scope_id,
          input.effectiveFrom,
          normTime(input.openTime),
          normTime(input.lateFrom),
          normTime(input.closeTime),
          current.punctuality_mode,
          newVersion,
        ]
      );
      const newRow = insertRes.rows[0];

      // 3. Auditoría
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'SCHEDULE_SUPERSEDED', 'SCHEDULE', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          newRow.id,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({ previousScheduleId: scheduleId, newVersion }),
        ]
      );

      await client.query('COMMIT');
      return this.mapScheduleRow(newRow);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  private mapScheduleRow(row: any): Schedule {
    return {
      id: row.id,
      schoolId: row.school_id,
      context: row.context,
      scopeType: row.scope_type,
      scopeId: row.scope_id,
      effectiveFrom:
        typeof row.effective_from === 'string'
          ? row.effective_from.slice(0, 10)
          : new Date(row.effective_from).toISOString().slice(0, 10),
      effectiveTo: row.effective_to
        ? typeof row.effective_to === 'string'
          ? row.effective_to.slice(0, 10)
          : new Date(row.effective_to).toISOString().slice(0, 10)
        : null,
      openTime: String(row.open_time),
      lateFrom: String(row.late_from),
      closeTime: String(row.close_time),
      punctualityMode: row.punctuality_mode,
      status: row.status,
      version: Number(row.version),
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    };
  }
}

