import { Pool } from 'pg';
import { randomUUID, createHash, createHmac } from 'node:crypto';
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
  StudentPhotoMetadata,
  SignedPhotoUrl,
  Enrollment,
  EnrollmentInput,
  EnrollmentInputSchema,
  EnrollmentChangeInput,
  EnrollmentChangeInputSchema,
  EnrollmentChangeResult,
  EnrollmentStatus,
} from '../contracts/dtos/student.js';
import {
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../contracts/errors.js';
import { sanitizeAndStripExif } from './image_sanitizer.js';
import { StudentTransactions, type StudentMutationContext } from './student_transactions.js';

export class StudentService {
  private pool: Pool;
  private clock: Clock;
  private authService: AuthService;
  private photoSigningSecret: string;

  constructor(
    pool: Pool,
    clock: Clock,
    authService: AuthService,
    photoSigningSecret: string = 'default-photo-signing-secret-for-test-purposes-32-chars'
  ) {
    this.pool = pool;
    this.clock = clock;
    this.authService = authService;
    this.photoSigningSecret = photoSigningSecret;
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
      ...(row.photo_available !== undefined ? { photoAvailable: row.photo_available } : {}),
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
    correlationId?: string,
    context?: StudentMutationContext
  ): Promise<Student> {
    const parseResult = StudentInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de estudiante inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    return new StudentTransactions(this.pool, this.clock, this.authService).run(actorId, schoolId, async client => {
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

      return this.mapRowToStudent(createdRow);
    }, context);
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
      dni?: string;
      shift?: 'morning' | 'afternoon';
      sectionId?: string;
    }
  ): Promise<StudentPage> {
    await this.assertSchoolAccess(actorId, schoolId);

    const limit = Math.min(Math.max(query.limit || 50, 1), 200);
    const params: any[] = [schoolId];
    let sql = `
      SELECT id, school_id, code, given_names, family_names, document_type, document_number, status, version, created_at, updated_at
      , EXISTS(SELECT 1 FROM app.student_photos p WHERE p.school_id=s.school_id AND p.student_id=s.id AND p.status='ACTIVE') AS photo_available
      FROM app.students s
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

    if (query.dni) {
      params.push(query.dni);
      sql += ` AND document_type = 'DNI' AND document_number = $${params.length}`;
    }
    if (query.shift || query.sectionId) {
      const school = (await this.pool.query('SELECT timezone FROM app.schools WHERE id=$1', [schoolId])).rows[0];
      params.push(this.clock.todaySchoolDay(school?.timezone || 'America/Lima'));
      const day = `$${params.length}`;
      sql += ` AND EXISTS(SELECT 1 FROM app.enrollments e
        JOIN app.sections sec ON sec.id=e.section_id AND sec.school_id=e.school_id
        JOIN app.academic_years ay ON ay.id=e.academic_year_id AND ay.id=sec.academic_year_id AND ay.school_id=e.school_id
        JOIN app.shifts sh ON sh.id=sec.shift_id AND sh.school_id=sec.school_id
        JOIN app.levels lev ON lev.id=sh.level_id AND lev.school_id=sh.school_id
        WHERE e.student_id=s.id AND e.school_id=s.school_id AND e.status IN ('ACTIVE','TRANSFERRED')
          AND e.valid_from <= ${day}::date AND (e.valid_to IS NULL OR e.valid_to >= ${day}::date)
          AND ay.start_date <= ${day}::date AND ay.end_date >= ${day}::date`;
      if (query.shift) {
        // Canonical institutional codes, also enforced by the calendar configuration boundary.
        params.push(query.shift === 'morning' ? 'MANANA' : 'TARDE', query.shift === 'morning' ? 'PRIMARIA' : 'SECUNDARIA');
        sql += ` AND sh.code=$${params.length-1} AND lev.code=$${params.length}`;
      }
      if (query.sectionId) { params.push(query.sectionId); sql += ` AND sec.id=$${params.length}`; }
      sql += ')';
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
    correlationId?: string,
    context?: StudentMutationContext
  ): Promise<Student> {
    const parseResult = StudentUpdateInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de actualización inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    return new StudentTransactions(this.pool, this.clock, this.authService).run(actorId, schoolId, async client => {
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

      return this.mapRowToStudent(updatedRow);
    }, context);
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
    correlationId?: string,
    context?: StudentMutationContext
  ): Promise<Student> {
    const parseResult = StudentDeactivateInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de desactivación inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    return new StudentTransactions(this.pool, this.clock, this.authService).run(actorId, schoolId, async client => {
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

      // Preserve credential history while making every pending or active card unusable.
      await client.query(`UPDATE app.student_qr_credentials SET status='REVOKED',revoked_at=$1,revoked_by=$2,
        revocation_reason=$3,version=version+1,updated_at=$1 WHERE school_id=$4 AND student_id=$5 AND status IN ('PENDING','ACTIVE')`,
        [this.clock.now(),actorId,input.reason,schoolId,studentId]);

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

      return this.mapRowToStudent(updatedRow);
    }, context);
  }

  /**
   * Sube una fotografía para un estudiante, purga metadatos EXIF, genera miniatura
   * y la almacena de forma privada y versionada (RF-STU-02, T-STU-02).
   */
  async uploadPhoto(
    actorId: string,
    schoolId: string,
    studentId: string,
    fileBuffer: Buffer,
    declaredMimeType?: string,
    correlationId?: string,
    context?: StudentMutationContext
  ): Promise<StudentPhotoMetadata> {

    // Sanitización, validación de magic bytes y eliminación de EXIF
    const sanitized = await sanitizeAndStripExif(fileBuffer, declaredMimeType);
    const fileHash = createHash('sha256').update(sanitized.sanitizedBuffer).digest('hex');

    return new StudentTransactions(this.pool, this.clock, this.authService).run(actorId, schoolId, async client => {
      const student = (await client.query(`SELECT id,status FROM app.students WHERE school_id=$1 AND id=$2 FOR UPDATE`, [schoolId,studentId])).rows[0];
      if (!student) throw new NotFoundError('Estudiante no encontrado en la institución');
      if (student.status !== 'ACTIVE') throw new ConflictError('El estudiante está desactivado.', 'STUDENT_INACTIVE');

      // 1. Marcar cualquier fotografía previa como SUPERSEDED
      await client.query(
        `UPDATE app.student_photos
         SET status = 'SUPERSEDED'
         WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
        [schoolId, studentId]
      );

      // 2. Determinar siguiente número de versión para el estudiante
      const verRes = await client.query(
        `SELECT COALESCE(MAX(version), 0) + 1 AS next_version
         FROM app.student_photos
         WHERE school_id = $1 AND student_id = $2`,
        [schoolId, studentId]
      );
      const nextVersion = Number(verRes.rows[0].next_version);

      // 3. Insertar nueva fotografía activa
      const insertRes = await client.query(
        `INSERT INTO app.student_photos (
           school_id, student_id, file_hash, mime_type, byte_size,
           image_data, thumbnail_data, status, version, created_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8, $9)
         RETURNING id, school_id, student_id, file_hash, mime_type, byte_size, status, version, created_at`,
        [
          schoolId,
          studentId,
          fileHash,
          sanitized.mimeType,
          sanitized.byteSize,
          sanitized.sanitizedBuffer,
          sanitized.thumbnailBuffer,
          nextVersion,
          actorId,
        ]
      );

      const row = insertRes.rows[0];

      // 4. Auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_PHOTO_UPLOADED', 'STUDENT_PHOTO', $3, $4, 'Actualización de fotografía oficial', $5)`,
        [
          schoolId,
          actorId,
          row.id,
          correlationId || randomUUID(),
          JSON.stringify({
            studentId,
            fileHash: row.file_hash,
            byteSize: row.byte_size,
            version: row.version,
          }),
        ]
      );


      return {
        id: row.id,
        schoolId: row.school_id,
        studentId: row.student_id,
        fileHash: row.file_hash,
        mimeType: row.mime_type,
        byteSize: Number(row.byte_size),
        status: row.status,
        version: Number(row.version),
        createdAt: new Date(row.created_at).toISOString(),
      };
    }, context);
  }

  /**
   * Genera una URL de visualización firmada de corta duración (TTL breve)
   * accesible exclusivamente para actores autorizados en la escuela (RF-STU-02, T-STU-02).
   */
  async getSignedPhotoUrl(
    actorId: string,
    schoolId: string,
    studentId: string,
    options?: { isThumbnail?: boolean; ttlSeconds?: number }
  ): Promise<SignedPhotoUrl> {
    await this.assertSchoolAccess(actorId, schoolId);

    // Verificar que el estudiante pertenece a la escuela
    const studentRes = await this.pool.query(
      `SELECT id FROM app.students WHERE school_id = $1 AND id = $2`,
      [schoolId, studentId]
    );
    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    // Obtener fotografía activa
    const photoRes = await this.pool.query(
      `SELECT id FROM app.student_photos
       WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
      [schoolId, studentId]
    );
    if (photoRes.rows.length === 0) {
      throw new NotFoundError('El estudiante no tiene una fotografía activa registrada');
    }

    const photoId = photoRes.rows[0].id;
    const ttl = Math.min(Math.max(options?.ttlSeconds || 300, 30), 3600); // Entre 30 seg y 1 hora (defecto 5 min)
    const expiresAtMs = this.clock.now().getTime() + ttl * 1000;

    // Firmar token principal
    const payload = {
      photoId,
      schoolId,
      studentId,
      isThumbnail: options?.isThumbnail ?? false,
      expiresAt: expiresAtMs,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', this.photoSigningSecret)
      .update(payloadB64)
      .digest('base64url');
    const token = `${payloadB64}.${signature}`;

    // Firmar token de miniatura
    const thumbPayload = { ...payload, isThumbnail: true };
    const thumbPayloadB64 = Buffer.from(JSON.stringify(thumbPayload)).toString('base64url');
    const thumbSig = createHmac('sha256', this.photoSigningSecret)
      .update(thumbPayloadB64)
      .digest('base64url');
    const thumbToken = `${thumbPayloadB64}.${thumbSig}`;

    return {
      photoId,
      studentId,
      url: `/api/students/${studentId}/photo?token=${token}`,
      token,
      expiresAt: new Date(expiresAtMs).toISOString(),
      thumbnailUrl: `/api/students/${studentId}/photo?token=${thumbToken}`,
    };
  }

  /**
   * Resuelve y valida el token firmado para entregar el buffer binario seguro de la fotografía
   * (RF-STU-02, T-STU-02).
   */
  async getPhotoByToken(
    token: string
  ): Promise<{ buffer: Buffer; mimeType: string; isThumbnail: boolean }> {
    if (!token || typeof token !== 'string') {
      throw new ForbiddenError('Token de acceso a fotografía no proporcionado');
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      throw new ForbiddenError('Formato de token de fotografía inválido');
    }

    const [payloadB64, signature] = parts;
    const expectedSig = createHmac('sha256', this.photoSigningSecret)
      .update(payloadB64)
      .digest('base64url');

    if (signature !== expectedSig) {
      throw new ForbiddenError('Firma del token de fotografía alterada o inválida');
    }

    let payload: { photoId: string; schoolId: string; studentId: string; isThumbnail: boolean; expiresAt: number };
    try {
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      throw new ForbiddenError('Cuerpo de token de fotografía corrupto');
    }

    if (this.clock.now().getTime() > payload.expiresAt) {
      throw new ForbiddenError('El enlace firmado de la fotografía ha expirado');
    }

    const res = await this.pool.query(
      `SELECT mime_type, image_data, thumbnail_data
       FROM app.student_photos
       WHERE id = $1 AND school_id = $2 AND student_id = $3`,
      [payload.photoId, payload.schoolId, payload.studentId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Fotografía no encontrada o eliminada');
    }

    const row = res.rows[0];
    const buffer =
      payload.isThumbnail && row.thumbnail_data
        ? (row.thumbnail_data as Buffer)
        : (row.image_data as Buffer);

    return {
      buffer,
      mimeType: row.mime_type,
      isThumbnail: payload.isThumbnail,
    };
  }

  /**
   * Consulta los metadatos de la fotografía activa de un estudiante sin exponer los bytes (RF-STU-02).
   */
  async getPhotoMetadata(
    actorId: string,
    schoolId: string,
    studentId: string
  ): Promise<StudentPhotoMetadata | null> {
    await this.assertSchoolAccess(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT id, school_id, student_id, file_hash, mime_type, byte_size, status, version, created_at
       FROM app.student_photos
       WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
      [schoolId, studentId]
    );

    if (res.rows.length === 0) {
      return null;
    }

    const row = res.rows[0];
    return {
      id: row.id,
      schoolId: row.school_id,
      studentId: row.student_id,
      fileHash: row.file_hash,
      mimeType: row.mime_type,
      byteSize: Number(row.byte_size),
      status: row.status,
      version: Number(row.version),
      createdAt: new Date(row.created_at).toISOString(),
    };
  }

  async getPrivatePhoto(actorId: string, schoolId: string, studentId: string, photoId: string): Promise<{ buffer: Buffer; mimeType: string }> {
    await this.assertAdmin(actorId, schoolId);
    const row = (await this.pool.query(`SELECT p.image_data,p.mime_type FROM app.student_photos p
      JOIN app.students s ON s.id=p.student_id AND s.school_id=p.school_id
      WHERE p.school_id=$1 AND p.student_id=$2 AND p.id=$3 AND p.status='ACTIVE'`, [schoolId,studentId,photoId])).rows[0];
    if (!row) throw new NotFoundError('Fotografía no encontrada.');
    // Recode old stored photographs too: historical uploads may predate safe decoding.
    const safe = await sanitizeAndStripExif(row.image_data, row.mime_type);
    return { buffer: safe.sanitizedBuffer, mimeType: safe.mimeType };
  }

  /**
   * Mapea fila de app.enrollments al DTO Enrollment.
   */
  private mapRowToEnrollment(row: any): Enrollment {
    const formatDate = (val: any) => {
      if (!val) return null;
      if (typeof val === 'string') return val.substring(0, 10);
      return new Date(val).toISOString().substring(0, 10);
    };

    return {
      id: row.id,
      schoolId: row.school_id,
      academicYearId: row.academic_year_id,
      studentId: row.student_id,
      sectionId: row.section_id,
      validFrom: formatDate(row.valid_from)!,
      validTo: formatDate(row.valid_to),
      status: row.status as EnrollmentStatus,
      reason: row.reason || null,
      version: Number(row.version),
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
    };
  }

  /**
   * Registra una nueva matrícula para un estudiante en una sección anual (RF-STU-03, T-STU-03).
   */
  async createEnrollment(
    actorId: string,
    schoolId: string,
    rawInput: EnrollmentInput,
    correlationId?: string
  ): Promise<Enrollment> {
    const parseResult = EnrollmentInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de matrícula inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    if (input.validTo && input.validFrom > input.validTo) {
      throw new ValidationError('La fecha de inicio (validFrom) no puede ser posterior a la fecha de término (validTo)');
    }

    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Verificar estudiante activo en la institución
      const stuRes = await client.query(
        `SELECT id, status FROM app.students WHERE school_id = $1 AND id = $2 FOR SHARE`,
        [schoolId, input.studentId]
      );
      if (stuRes.rows.length === 0) {
        throw new NotFoundError('Estudiante no encontrado en la institución');
      }
      if (stuRes.rows[0].status !== 'ACTIVE') {
        throw new ConflictError('No se puede matricular a un estudiante en estado inactivo');
      }

      // 2. Verificar año académico en la institución
      const yearRes = await client.query(
        `SELECT id, status, start_date, end_date FROM app.academic_years WHERE school_id = $1 AND id = $2 FOR SHARE`,
        [schoolId, input.academicYearId]
      );
      if (yearRes.rows.length === 0) {
        throw new NotFoundError('Año lectivo no encontrado en la institución');
      }
      if (yearRes.rows[0].status === 'CLOSED') {
        throw new ConflictError('El año lectivo indicado ya se encuentra cerrado');
      }

      // 3. Verificar sección en la institución y año
      const secRes = await client.query(
        `SELECT id, academic_year_id FROM app.sections WHERE school_id = $1 AND id = $2 FOR SHARE`,
        [schoolId, input.sectionId]
      );
      if (secRes.rows.length === 0) {
        throw new NotFoundError('Sección no encontrada en la institución');
      }
      if (secRes.rows[0].academic_year_id !== input.academicYearId) {
        throw new ValidationError('La sección indicada no pertenece al año lectivo especificado');
      }

      // 4. Exclusión de solapamiento transaccional estricta
      const overlapRes = await client.query(
        `SELECT id FROM app.enrollments
         WHERE school_id = $1
           AND student_id = $2
           AND academic_year_id = $3
           AND status IN ('ACTIVE', 'TRANSFERRED')
           AND (valid_to IS NULL OR valid_to >= $4::date)
           AND ($5::date IS NULL OR valid_from <= $5::date)
         FOR UPDATE`,
        [schoolId, input.studentId, input.academicYearId, input.validFrom, input.validTo || null]
      );

      if (overlapRes.rows.length > 0) {
        throw new ConflictError('El estudiante ya cuenta con una matrícula activa o transferida en el rango de fechas especificado');
      }

      // 5. Inserción de la nueva matrícula
      const insertRes = await client.query(
        `INSERT INTO app.enrollments (
           school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_by
         ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, 1, $8)
         RETURNING id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_at, updated_at`,
        [
          schoolId,
          input.academicYearId,
          input.studentId,
          input.sectionId,
          input.validFrom,
          input.validTo || null,
          input.reason,
          actorId,
        ]
      );

      const createdRow = insertRes.rows[0];

      // 6. Auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_ENROLLED', 'ENROLLMENT', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          createdRow.id,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({
            academicYearId: input.academicYearId,
            studentId: input.studentId,
            sectionId: input.sectionId,
            validFrom: input.validFrom,
            validTo: input.validTo || null,
          }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToEnrollment(createdRow);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Realiza un cambio de sección (traslado) con fecha efectiva futura (RF-STU-03, T-STU-03).
   * La matrícula anterior se cierra el día previo con estado TRANSFERRED,
   * garantizando que las asistencias pasadas queden 100% inmutables asociadas a la sección original.
   */
  async changeEnrollment(
    actorId: string,
    schoolId: string,
    enrollmentId: string,
    rawInput: EnrollmentChangeInput,
    correlationId?: string
  ): Promise<EnrollmentChangeResult> {
    const parseResult = EnrollmentChangeInputSchema.safeParse(rawInput);
    if (!parseResult.success) {
      throw new ValidationError(`Datos de traslado inválidos: ${parseResult.error.issues.map((i) => i.message).join(', ')}`);
    }
    const input = parseResult.data;

    await this.assertAdmin(actorId, schoolId);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Obtener matrícula actual con bloqueo pesimista
      const currentRes = await client.query(
        `SELECT id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, version
         FROM app.enrollments
         WHERE school_id = $1 AND id = $2
         FOR UPDATE`,
        [schoolId, enrollmentId]
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Matrícula no encontrada');
      }

      const current = currentRes.rows[0];

      if (current.status !== 'ACTIVE') {
        throw new ConflictError('Solo una matrícula en estado activo puede ser objeto de traslado');
      }

      if (Number(current.version) !== input.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia: la versión esperada (${input.expectedVersion}) no coincide con la versión actual (${current.version})`
        );
      }

      if (current.section_id === input.newSectionId) {
        throw new ValidationError('La nueva sección no puede ser idéntica a la sección actual del estudiante');
      }

      const curValidFrom = typeof current.valid_from === 'string'
        ? current.valid_from.substring(0, 10)
        : new Date(current.valid_from).toISOString().substring(0, 10);

      if (input.effectiveDate <= curValidFrom) {
        throw new ValidationError(
          `La fecha efectiva del cambio de sección (${input.effectiveDate}) debe ser estrictamente posterior a la fecha de inicio de la matrícula actual (${curValidFrom})`
        );
      }

      // 2. Verificar que la nueva sección pertenezca al mismo colegio y año académico
      const newSecRes = await client.query(
        `SELECT id, academic_year_id FROM app.sections WHERE school_id = $1 AND id = $2 FOR SHARE`,
        [schoolId, input.newSectionId]
      );

      if (newSecRes.rows.length === 0) {
        throw new NotFoundError('La nueva sección indicada no existe en la institución');
      }

      if (newSecRes.rows[0].academic_year_id !== current.academic_year_id) {
        throw new ValidationError('La nueva sección debe pertenecer al mismo año lectivo de la matrícula actual');
      }

      // 3. Cerrar matrícula anterior el día anterior a la fecha efectiva con estado TRANSFERRED
      const updatePrevRes = await client.query(
        `UPDATE app.enrollments
         SET valid_to = ($1::date - INTERVAL '1 day')::date,
             status = 'TRANSFERRED',
             version = version + 1,
             updated_at = NOW()
         WHERE school_id = $2 AND id = $3
         RETURNING id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_at, updated_at`,
        [input.effectiveDate, schoolId, enrollmentId]
      );
      const prevUpdated = updatePrevRes.rows[0];

      // 4. Crear la nueva matrícula activa a partir de la fecha efectiva
      const insertNewRes = await client.query(
        `INSERT INTO app.enrollments (
           school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_by
         ) VALUES ($1, $2, $3, $4, $5, NULL, 'ACTIVE', $6, 1, $7)
         RETURNING id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_at, updated_at`,
        [
          schoolId,
          current.academic_year_id,
          current.student_id,
          input.newSectionId,
          input.effectiveDate,
          input.reason,
          actorId,
        ]
      );
      const newCreated = insertNewRes.rows[0];

      // 5. Auditoría de ambos eventos
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'ENROLLMENT_TRANSFERRED', 'ENROLLMENT', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          prevUpdated.id,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({
            newSectionId: input.newSectionId,
            effectiveDate: input.effectiveDate,
            closedValidTo: prevUpdated.valid_to,
          }),
        ]
      );

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'STUDENT_ENROLLED', 'ENROLLMENT', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          newCreated.id,
          correlationId || randomUUID(),
          input.reason,
          JSON.stringify({
            previousEnrollmentId: prevUpdated.id,
            sectionId: input.newSectionId,
            validFrom: input.effectiveDate,
          }),
        ]
      );

      await client.query('COMMIT');

      return {
        previousEnrollment: this.mapRowToEnrollment(prevUpdated),
        newEnrollment: this.mapRowToEnrollment(newCreated),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Resuelve a qué sección pertenecía el estudiante en una fecha escolar específica (RF-STU-03).
   * Fundamental para garantizar que la asistencia histórica del aula use la sección correcta.
   */
  async getEnrollmentAtDate(
    actorId: string,
    schoolId: string,
    studentId: string,
    targetDate: string
  ): Promise<Enrollment | null> {
    await this.assertSchoolAccess(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_at, updated_at
       FROM app.enrollments
       WHERE school_id = $1
         AND student_id = $2
         AND status IN ('ACTIVE', 'TRANSFERRED')
         AND valid_from <= $3::date
         AND (valid_to IS NULL OR valid_to >= $3::date)
       ORDER BY valid_from DESC
       LIMIT 1`,
      [schoolId, studentId, targetDate]
    );

    if (res.rows.length === 0) {
      return null;
    }

    return this.mapRowToEnrollment(res.rows[0]);
  }

  /**
   * Consulta el historial completo de matrículas de un estudiante ordenado cronológicamente (RF-STU-03).
   */
  async listEnrollmentHistory(
    actorId: string,
    schoolId: string,
    studentId: string
  ): Promise<Enrollment[]> {
    await this.assertSchoolAccess(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT id, school_id, academic_year_id, student_id, section_id, valid_from, valid_to, status, reason, version, created_at, updated_at
       FROM app.enrollments
       WHERE school_id = $1 AND student_id = $2
       ORDER BY valid_from ASC, created_at ASC`,
      [schoolId, studentId]
    );

    return res.rows.map((r) => this.mapRowToEnrollment(r));
  }
}
