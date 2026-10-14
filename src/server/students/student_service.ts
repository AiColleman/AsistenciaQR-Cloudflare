import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import {
  Student,
  StudentInput,
  StudentInputSchema,
  StudentUpdateInput,
  StudentUpdateInputSchema,
  StudentDeactivateInput,
  StudentDeactivateInputSchema,
  StudentPage,
  StudentStatus,
} from '../contracts/dtos/student.js';
import {
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../contracts/errors.js';

export class StudentService {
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar el padrón de estudiantes');
    }
  }

  /**
   * Verifica que el actor tenga acceso vigente a la escuela (ADMIN, TEACHER, STAFF, GUARDIAN).
   */
  private async assertSchoolAccess(actorId: string, schoolId: string): Promise<void> {
    const today = this.clock.todaySchoolDay();
    const res = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );

    if (res.rows.length === 0) {
      throw new ForbiddenError('Acción restringida: actor sin acceso activo a la escuela especificada');
    }
  }

  /**
   * Mapea fila de app.students al DTO Student.
   */
  private mapRowToStudent(row: any): Student {
    return {
      id: row.id,
      schoolId: row.school_id,
      code: row.code,
      givenNames: row.given_names,
      familyNames: row.family_names,
      documentType: row.document_type || null,
      documentNumber: row.document_number || null,
      status: row.status as StudentStatus,
      version: Number(row.version),
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
    };
  }

  /**
   * Registra un nuevo estudiante en la institución (RF-STU-01, T-STU-01).
   */
  async createStudent(
    actorId: string,
    schoolId: string,
    rawInput: StudentInput,
    correlationId?: string
  ): Promise<Student> {
    const parseResult = StudentInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de estudiante inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Verificar unicidad de código de estudiante en la escuela
      const existing = await client.query(
        `SELECT 1 FROM app.students WHERE school_id = $1 AND code = $2`,
        [schoolId, input.code]
      );
      if (existing.rows.length > 0) {
        throw new ConflictError(`Ya existe un estudiante con el código '${input.code}' en esta institución`);
      }

      const insertRes = await client.query(
        `INSERT INTO app.students (
           school_id, code, given_names, family_names, document_type, document_number, status, version
         ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', 1)
         RETURNING id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at`,
        [
          schoolId,
          input.code,
          input.givenNames,
          input.familyNames,
          input.documentType || 'DNI',
          input.documentNumber || null,
        ]
      );

      const createdRow = insertRes.rows[0];

      // Auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_CREATED', 'STUDENT', $3, $4, 'Registro inicial de estudiante en padrón escolar', $5)`,
        [
          schoolId,
          actorId,
          createdRow.id,
          correlationId || randomUUID(),
          JSON.stringify({
            code: createdRow.code,
            givenNames: createdRow.given_names,
            familyNames: createdRow.family_names,
            documentNumber: createdRow.document_number,
          }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToStudent(createdRow);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Obtiene la ficha de un estudiante por su identificador único (RF-STU-01).
   */
  async getStudent(actorId: string, schoolId: string, studentId: string): Promise<Student> {
    await this.assertSchoolAccess(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at
       FROM app.students
       WHERE school_id = $1 AND id = $2`,
      [schoolId, studentId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    return this.mapRowToStudent(res.rows[0]);
  }

  /**
   * Lista estudiantes con paginación y filtros opcionales (RF-STU-01).
   */
  async listStudents(
    actorId: string,
    schoolId: string,
    query: {
      status?: StudentStatus;
      search?: string;
      limit?: number;
      cursor?: string;
    }
  ): Promise<StudentPage> {
    await this.assertSchoolAccess(actorId, schoolId);

    const limit = Math.min(Math.max(query.limit || 50, 1), 200);
    const params: any[] = [schoolId];
    let sql = `
      SELECT id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at
      FROM app.students
      WHERE school_id = $1
    `;

    if (query.status) {
      params.push(query.status);
      sql += ` AND status = $${params.length}`;
    }

    if (query.search && query.search.trim().length > 0) {
      params.push(`%${query.search.trim()}%`);
      const searchIdx = params.length;
      sql += ` AND (code ILIKE $${searchIdx} OR given_names ILIKE $${searchIdx} OR family_names ILIKE $${searchIdx} OR (document_number IS NOT NULL AND document_number ILIKE $${searchIdx}))`;
    }

    if (query.cursor) {
      params.push(query.cursor);
      sql += ` AND code > $${params.length}`;
    }

    sql += ` ORDER BY code ASC LIMIT $${params.length + 1}`;
    params.push(limit + 1);

    const res = await this.pool.query(sql, params);
    const hasMore = res.rows.length > limit;
    const items = hasMore ? res.rows.slice(0, limit) : res.rows;
    const nextCursor = hasMore ? items[items.length - 1].code : null;

    return {
      items: items.map((r) => this.mapRowToStudent(r)),
      nextCursor,
    };
  }

  /**
   * Actualiza datos maestros de un estudiante con control de concurrencia optimista (RF-STU-01).
   */
  async updateStudent(
    actorId: string,
    schoolId: string,
    studentId: string,
    rawInput: StudentUpdateInput,
    correlationId?: string
  ): Promise<Student> {
    const parseResult = StudentUpdateInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de actualización inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const currentRes = await client.query(
        `SELECT id, school_id, code, given_names, family_names, document_type, document_number, status, version
         FROM app.students
         WHERE school_id = $1 AND id = $2
         FOR UPDATE`,
        [schoolId, studentId]
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Estudiante no encontrado');
      }

      const current = currentRes.rows[0];

      if (Number(current.version) !== input.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia: la versión esperada (${input.expectedVersion}) no coincide con la versión actual en base de datos (${current.version})`
        );
      }

      const newGivenNames = input.givenNames ?? current.given_names;
      const newFamilyNames = input.familyNames ?? current.family_names;
      const newDocType = input.documentType ?? current.document_type;
      const newDocNumber = input.documentNumber !== undefined ? input.documentNumber : current.document_number;

      const updateRes = await client.query(
        `UPDATE app.students
         SET given_names = $1,
             family_names = $2,
             document_type = $3,
             document_number = $4,
             version = version + 1,
             updated_at = NOW()
         WHERE school_id = $5 AND id = $6
         RETURNING id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at`,
        [newGivenNames, newFamilyNames, newDocType, newDocNumber, schoolId, studentId]
      );

      const updatedRow = updateRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_UPDATED', 'STUDENT', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          studentId,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({
            previous: {
              givenNames: current.given_names,
              familyNames: current.family_names,
              documentType: current.document_type,
              documentNumber: current.document_number,
              version: current.version,
            },
            updated: {
              givenNames: updatedRow.given_names,
              familyNames: updatedRow.family_names,
              documentType: updatedRow.document_type,
              documentNumber: updatedRow.document_number,
              version: updatedRow.version,
            },
          }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToStudent(updatedRow);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Desactiva lógicamente a un estudiante preservando el historial completo (RF-STU-01).
   * No realiza borrado físico destructivo bajo ninguna circunstancia.
   */
  async deactivateStudent(
    actorId: string,
    schoolId: string,
    studentId: string,
    rawInput: StudentDeactivateInput,
    correlationId?: string
  ): Promise<Student> {
    const parseResult = StudentDeactivateInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de desactivación inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const currentRes = await client.query(
        `SELECT id, school_id, code, given_names, family_names, document_type, document_number, status, version
         FROM app.students
         WHERE school_id = $1 AND id = $2
         FOR UPDATE`,
        [schoolId, studentId]
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Estudiante no encontrado');
      }

      const current = currentRes.rows[0];

      if (Number(current.version) !== input.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia: la versión esperada (${input.expectedVersion}) no coincide con la versión actual en base de datos (${current.version})`
        );
      }

      const updateRes = await client.query(
        `UPDATE app.students
         SET status = 'INACTIVE',
             version = version + 1,
             updated_at = NOW()
         WHERE school_id = $1 AND id = $2
         RETURNING id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at`,
        [schoolId, studentId]
      );

      const updatedRow = updateRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_DEACTIVATED', 'STUDENT', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          studentId,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({
            previousStatus: current.status,
            newStatus: 'INACTIVE',
            version: updatedRow.version,
          }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToStudent(updatedRow);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
