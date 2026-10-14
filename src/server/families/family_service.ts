import { Pool } from 'pg';
import { randomUUID, createHash } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../contracts/errors.js';

export interface Guardian {
  id: string;
  schoolId: string;
  accountId?: string | null;
  givenNames: string;
  familyNames: string;
  documentType: string;
  documentNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface GuardianCreateInput {
  givenNames: string;
  familyNames: string;
  documentType?: string;
  documentNumber?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface GuardianUpdateInput {
  givenNames?: string;
  familyNames?: string;
  documentType?: string;
  documentNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  expectedVersion: number;
  reason: string;
}

export interface GuardianStudentLink {
  id: string;
  schoolId: string;
  guardianId: string;
  studentId: string;
  relationship: string;
  isPrimaryContact: boolean;
  validFrom: string;
  validTo?: string | null;
  status: 'ACTIVE' | 'REVOKED';
  revocationReason?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  guardianName?: string;
  studentName?: string;
  studentCode?: string;
}

export interface GuardianLinkCreateInput {
  guardianId: string;
  studentId: string;
  relationship?: string;
  isPrimaryContact?: boolean;
  validFrom: string;
  validTo?: string | null;
}

export interface ChangeFamilyContactInput {
  guardianId: string;
  contactType: 'PHONE' | 'EMAIL';
  newValue: string;
  assistanceReason?: string;
}

export interface ChangeFamilyContactResult {
  verificationId: string;
  guardianId: string;
  contactType: 'PHONE' | 'EMAIL';
  newValue: string;
  verificationCode: string;
  verificationToken: string;
  expiresAt: string;
  status: 'PENDING';
}

export interface VerifyFamilyContactInput {
  verificationId: string;
  verificationCode?: string;
  verificationToken?: string;
  assistanceReason?: string;
}

export interface VerifyFamilyContactResult {
  verificationId: string;
  guardianId: string;
  contactType: 'PHONE' | 'EMAIL';
  verifiedValue: string;
  verifiedAt: string;
  status: 'VERIFIED';
}

export class FamilyService {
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar apoderados y vínculos');
    }
  }

  /**
   * Registra un nuevo apoderado institucional (RF-FAM-01).
   */
  async createGuardian(
    actorId: string,
    schoolId: string,
    input: GuardianCreateInput,
    correlationId?: string
  ): Promise<Guardian> {
    await this.assertAdmin(actorId, schoolId);

    const givenNames = (input.givenNames || '').trim();
    const familyNames = (input.familyNames || '').trim();

    if (!givenNames || !familyNames) {
      throw new ValidationError('Nombres y apellidos del apoderado son campos obligatorios');
    }

    const docType = (input.documentType || 'DNI').trim();
    const docNumber = input.documentNumber ? input.documentNumber.trim() : null;
    const phone = input.phone ? input.phone.trim() : null;
    const email = input.email ? input.email.trim().toLowerCase() : null;

    const res = await this.pool.query(
      `INSERT INTO app.guardians (
         school_id, given_names, family_names, document_type, document_number, phone, email, status, version, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', 1, $8)
       RETURNING id, school_id, account_id, given_names, family_names, document_type, document_number, phone, email, status, version, created_at, updated_at`,
      [schoolId, givenNames, familyNames, docType, docNumber, phone, email, actorId]
    );

    const guardian = res.rows[0];

    await this.pool.query(
      `INSERT INTO app.audit_events (
         school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
       ) VALUES ($1, $2, 'GUARDIAN_CREATED', 'GUARDIAN', $3, $4, 'Registro de apoderado institucional', $5)`,
      [
        schoolId,
        actorId,
        guardian.id,
        correlationId || randomUUID(),
        JSON.stringify({ givenNames, familyNames, docType, docNumber, email }),
      ]
    );

    return this.mapRowToGuardian(guardian);
  }

  /**
   * Obtiene la ficha de un apoderado (RF-FAM-01).
   */
  async getGuardian(actorId: string, schoolId: string, guardianId: string): Promise<Guardian> {
    await this.assertAdmin(actorId, schoolId);

    const res = await this.pool.query(
      `SELECT id, school_id, account_id, given_names, family_names, document_type, document_number, phone, email, status, version, created_at, updated_at
       FROM app.guardians
       WHERE school_id = $1 AND id = $2`,
      [schoolId, guardianId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Apoderado no encontrado en la institución');
    }

    return this.mapRowToGuardian(res.rows[0]);
  }

  /**
   * Actualiza datos maestros de un apoderado con control de versión concurrente (RF-FAM-01).
   */
  async updateGuardian(
    actorId: string,
    schoolId: string,
    guardianId: string,
    input: GuardianUpdateInput,
    correlationId?: string
  ): Promise<Guardian> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.reason || input.reason.trim().length < 10) {
      throw new ValidationError('El motivo de actualización debe tener al menos 10 caracteres');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const currentRes = await client.query(
        `SELECT id, school_id, given_names, family_names, document_type, document_number, phone, email, status, version
         FROM app.guardians
         WHERE school_id = $1 AND id = $2
         FOR UPDATE`,
        [schoolId, guardianId]
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Apoderado no encontrado en la institución');
      }

      const current = currentRes.rows[0];
      if (current.version !== input.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia: la versión del apoderado (${current.version}) no coincide con la esperada (${input.expectedVersion})`
        );
      }

      const givenNames = input.givenNames !== undefined ? input.givenNames.trim() : current.given_names;
      const familyNames = input.familyNames !== undefined ? input.familyNames.trim() : current.family_names;
      const docType = input.documentType !== undefined ? input.documentType.trim() : current.document_type;
      const docNumber = input.documentNumber !== undefined ? (input.documentNumber ? input.documentNumber.trim() : null) : current.document_number;
      const phone = input.phone !== undefined ? (input.phone ? input.phone.trim() : null) : current.phone;
      const email = input.email !== undefined ? (input.email ? input.email.trim().toLowerCase() : null) : current.email;

      const updateRes = await client.query(
        `UPDATE app.guardians
         SET given_names = $1, family_names = $2, document_type = $3, document_number = $4, phone = $5, email = $6,
             version = version + 1, updated_at = NOW()
         WHERE id = $7
         RETURNING id, school_id, account_id, given_names, family_names, document_type, document_number, phone, email, status, version, created_at, updated_at`,
        [givenNames, familyNames, docType, docNumber, phone, email, guardianId]
      );
      const updated = updateRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'GUARDIAN_UPDATED', 'GUARDIAN', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          guardianId,
          correlationId || randomUUID(),
          input.reason.trim(),
          JSON.stringify({ givenNames, familyNames, docType, docNumber, phone, email, version: updated.version }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToGuardian(updated);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Lista apoderados registrados en la institución (RF-FAM-01).
   */
  async listGuardians(
    actorId: string,
    schoolId: string,
    query?: { search?: string; status?: 'ACTIVE' | 'INACTIVE'; limit?: number }
  ): Promise<Guardian[]> {
    await this.assertAdmin(actorId, schoolId);

    const conditions = ['school_id = $1'];
    const params: any[] = [schoolId];

    if (query?.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }

    if (query?.search && query.search.trim().length > 0) {
      params.push(`%${query.search.trim()}%`);
      const idx = params.length;
      conditions.push(`(given_names ILIKE $${idx} OR family_names ILIKE $${idx} OR document_number ILIKE $${idx})`);
    }

    const limit = query?.limit || 50;
    params.push(limit);

    const res = await this.pool.query(
      `SELECT id, school_id, account_id, given_names, family_names, document_type, document_number, phone, email, status, version, created_at, updated_at
       FROM app.guardians
       WHERE ${conditions.join(' AND ')}
       ORDER BY family_names ASC, given_names ASC
       LIMIT $${params.length}`,
      params
    );

    return res.rows.map((r) => this.mapRowToGuardian(r));
  }

  /**
   * Crea y verifica formalmente un vínculo entre apoderado y estudiante (RF-FAM-01).
   */
  async createGuardianLink(
    actorId: string,
    schoolId: string,
    input: GuardianLinkCreateInput,
    correlationId?: string
  ): Promise<GuardianStudentLink> {
    await this.assertAdmin(actorId, schoolId);

    if (input.validTo && input.validFrom > input.validTo) {
      throw new ValidationError('La fecha de inicio de vigencia no puede ser posterior a la fecha de fin');
    }

    // 1. Validar que el apoderado exista en la escuela
    const guardianRes = await this.pool.query(
      `SELECT id, given_names, family_names FROM app.guardians WHERE school_id = $1 AND id = $2 AND status = 'ACTIVE'`,
      [schoolId, input.guardianId]
    );
    if (guardianRes.rows.length === 0) {
      throw new NotFoundError('Apoderado no encontrado en la institución');
    }
    const guardian = guardianRes.rows[0];

    // 2. Validar que el estudiante exista en la escuela
    const studentRes = await this.pool.query(
      `SELECT id, code, given_names, family_names FROM app.students WHERE school_id = $1 AND id = $2 AND status = 'ACTIVE'`,
      [schoolId, input.studentId]
    );
    if (studentRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }
    const student = studentRes.rows[0];

    const relationship = input.relationship || 'LEGAL_GUARDIAN';
    const isPrimary = input.isPrimaryContact ?? false;

    const res = await this.pool.query(
      `INSERT INTO app.guardian_student_links (
         school_id, guardian_id, student_id, relationship, is_primary_contact, valid_from, valid_to, status, version, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', 1, $8)
       RETURNING id, school_id, guardian_id, student_id, relationship, is_primary_contact, valid_from, valid_to, status, revocation_reason, version, created_at, updated_at`,
      [schoolId, input.guardianId, input.studentId, relationship, isPrimary, input.validFrom, input.validTo || null, actorId]
    );

    const link = res.rows[0];

    await this.pool.query(
      `INSERT INTO app.audit_events (
         school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
       ) VALUES ($1, $2, 'GUARDIAN_LINK_CREATED', 'GUARDIAN_STUDENT_LINK', $3, $4, 'Verificación y formalización de vínculo apoderado-estudiante', $5)`,
      [
        schoolId,
        actorId,
        link.id,
        correlationId || randomUUID(),
        JSON.stringify({
          guardianId: input.guardianId,
          studentId: input.studentId,
          relationship,
          isPrimary,
          validFrom: input.validFrom,
        }),
      ]
    );

    return {
      ...this.mapRowToLink(link),
      guardianName: `${guardian.given_names} ${guardian.family_names}`,
      studentName: `${student.given_names} ${student.family_names}`,
      studentCode: student.code,
    };
  }

  /**
   * Revoca un vínculo familiar con motivo de auditoría y control de versión (RF-FAM-01).
   */
  async revokeGuardianLink(
    actorId: string,
    schoolId: string,
    linkId: string,
    input: { reason: string; expectedVersion: number },
    correlationId?: string
  ): Promise<GuardianStudentLink> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.reason || input.reason.trim().length < 10) {
      throw new ValidationError('El motivo de revocación debe tener al menos 10 caracteres');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const currentRes = await client.query(
        `SELECT id, school_id, guardian_id, student_id, relationship, is_primary_contact, valid_from, valid_to, status, revocation_reason, version
         FROM app.guardian_student_links
         WHERE school_id = $1 AND id = $2
         FOR UPDATE`,
        [schoolId, linkId]
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundError('Vínculo familiar no encontrado en la institución');
      }

      const current = currentRes.rows[0];

      if (current.status === 'REVOKED') {
        throw new ConflictError('El vínculo familiar ya fue revocado previamente');
      }

      if (current.version !== input.expectedVersion) {
        throw new ConflictError(
          `Conflicto de concurrencia: la versión del vínculo (${current.version}) no coincide con la esperada (${input.expectedVersion})`
        );
      }

      const updateRes = await client.query(
        `UPDATE app.guardian_student_links
         SET status = 'REVOKED', revocation_reason = $1, version = version + 1, updated_at = NOW(), revoked_by = $2
         WHERE id = $3
         RETURNING id, school_id, guardian_id, student_id, relationship, is_primary_contact, valid_from, valid_to, status, revocation_reason, version, created_at, updated_at`,
        [input.reason.trim(), actorId, linkId]
      );
      const updated = updateRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'GUARDIAN_LINK_REVOKED', 'GUARDIAN_STUDENT_LINK', $3, $4, $5, $6)`,
        [
          schoolId,
          actorId,
          linkId,
          correlationId || randomUUID(),
          input.reason.trim(),
          JSON.stringify({
            guardianId: current.guardian_id,
            studentId: current.student_id,
            version: updated.version,
          }),
        ]
      );

      await client.query('COMMIT');
      return this.mapRowToLink(updated);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Lista vínculos familiares con filtros por apoderado o estudiante (RF-FAM-01).
   */
  async listGuardianLinks(
    actorId: string,
    schoolId: string,
    filter: { guardianId?: string; studentId?: string; status?: 'ACTIVE' | 'REVOKED' }
  ): Promise<GuardianStudentLink[]> {
    await this.assertAdmin(actorId, schoolId);

    const conditions = ['l.school_id = $1'];
    const params: any[] = [schoolId];

    if (filter.guardianId) {
      params.push(filter.guardianId);
      conditions.push(`l.guardian_id = $${params.length}`);
    }

    if (filter.studentId) {
      params.push(filter.studentId);
      conditions.push(`l.student_id = $${params.length}`);
    }

    if (filter.status) {
      params.push(filter.status);
      conditions.push(`l.status = $${params.length}`);
    }

    const res = await this.pool.query(
      `SELECT l.id, l.school_id, l.guardian_id, l.student_id, l.relationship, l.is_primary_contact,
              l.valid_from, l.valid_to, l.status, l.revocation_reason, l.version, l.created_at, l.updated_at,
              g.given_names as guardian_given_names, g.family_names as guardian_family_names,
              s.code as student_code, s.given_names as student_given_names, s.family_names as student_family_names
       FROM app.guardian_student_links l
       JOIN app.guardians g ON g.id = l.guardian_id
       JOIN app.students s ON s.id = l.student_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY l.created_at DESC`,
      params
    );

    return res.rows.map((r) => ({
      ...this.mapRowToLink(r),
      guardianName: `${r.guardian_given_names} ${r.guardian_family_names}`,
      studentName: `${r.student_given_names} ${r.student_family_names}`,
      studentCode: r.student_code,
    }));
  }

  private mapRowToGuardian(r: any): Guardian {
    return {
      id: r.id,
      schoolId: r.school_id,
      accountId: r.account_id || null,
      givenNames: r.given_names,
      familyNames: r.family_names,
      documentType: r.document_type,
      documentNumber: r.document_number || null,
      phone: r.phone || null,
      email: r.email || null,
      status: r.status,
      version: Number(r.version),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  private mapRowToLink(r: any): GuardianStudentLink {
    return {
      id: r.id,
      schoolId: r.school_id,
      guardianId: r.guardian_id,
      studentId: r.student_id,
      relationship: r.relationship,
      isPrimaryContact: Boolean(r.is_primary_contact),
      validFrom: typeof r.valid_from === 'string' ? r.valid_from : r.valid_from.toISOString().split('T')[0],
      validTo: r.valid_to ? (typeof r.valid_to === 'string' ? r.valid_to : r.valid_to.toISOString().split('T')[0]) : null,
      status: r.status,
      revocationReason: r.revocation_reason || null,
      version: Number(r.version),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  /**
   * Inicia solicitud de cambio de teléfono o email de un apoderado (RF-FAM-02).
   */
  async changeFamilyContact(
    actorId: string,
    schoolId: string,
    input: ChangeFamilyContactInput
  ): Promise<ChangeFamilyContactResult> {
    const today = this.clock.todaySchoolDay();
    const roleRes = await this.pool.query(
      `SELECT role FROM app.account_roles 
       WHERE account_id = $1 AND school_id = $2 
         AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );
    const roles = roleRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('No autorizado para modificar contactos de apoderados');
    }

    const guardianRes = await this.pool.query(
      `SELECT * FROM app.guardians WHERE id = $1 AND school_id = $2`,
      [input.guardianId, schoolId]
    );
    if (guardianRes.rows.length === 0) {
      throw new NotFoundError('Apoderado no encontrado en la institución');
    }
    const guardian = guardianRes.rows[0];

    if (!isAdmin && guardian.account_id !== actorId) {
      throw new ForbiddenError('No autorizado para modificar los datos de otro apoderado');
    }

    if (isAdmin && input.assistanceReason !== undefined) {
      if (input.assistanceReason.trim().length < 10) {
        throw new ValidationError('El motivo de asistencia institucional debe tener al menos 10 caracteres');
      }
    }

    if (!['PHONE', 'EMAIL'].includes(input.contactType)) {
      throw new ValidationError(`Tipo de contacto inválido: ${input.contactType}`);
    }

    const trimmedValue = (input.newValue || '').trim();
    if (!trimmedValue) {
      throw new ValidationError('El valor del nuevo contacto no puede estar vacío');
    }

    if (input.contactType === 'PHONE') {
      if (trimmedValue.length < 6 || trimmedValue.length > 30) {
        throw new ValidationError('El número de teléfono debe tener entre 6 y 30 caracteres');
      }
    } else if (input.contactType === 'EMAIL') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedValue)) {
        throw new ValidationError('Formato de correo electrónico inválido');
      }
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationToken = randomUUID().replace(/-/g, '');
    const verificationTokenHash = createHash('sha256').update(verificationToken).digest('hex');
    const now = this.clock.now();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);

    const verifRes = await this.pool.query(
      `INSERT INTO app.guardian_contact_verifications (
         school_id, guardian_id, contact_type, new_value, verification_code, verification_token_hash,
         status, assisted_by, assistance_reason, expires_at, created_at
       ) VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7, $8, $9, $10)
       RETURNING id`,
      [
        schoolId,
        input.guardianId,
        input.contactType,
        trimmedValue,
        verificationCode,
        verificationTokenHash,
        isAdmin && input.assistanceReason ? actorId : null,
        input.assistanceReason ? input.assistanceReason.trim() : null,
        expiresAt,
        now,
      ]
    );

    const verificationId = verifRes.rows[0].id;

    await this.pool.query(
      `INSERT INTO app.audit_events (
         school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
       ) VALUES ($1, $2, 'FAMILY_CONTACT_CHANGE_REQUESTED', 'GUARDIAN_CONTACT_VERIFICATION', $3, $4, $5, $6, $7)`,
      [
        schoolId,
        actorId,
        verificationId,
        randomUUID(),
        input.assistanceReason ? input.assistanceReason.trim() : 'Solicitud de cambio de contacto familiar',
        JSON.stringify({
          guardianId: input.guardianId,
          contactType: input.contactType,
          newValue: trimmedValue,
          expiresAt: expiresAt.toISOString(),
        }),
        now,
      ]
    );

    return {
      verificationId,
      guardianId: input.guardianId,
      contactType: input.contactType,
      newValue: trimmedValue,
      verificationCode,
      verificationToken,
      expiresAt: expiresAt.toISOString(),
      status: 'PENDING',
    };
  }

  /**
   * Confirma y activa el nuevo contacto tras verificación exitosa (RF-FAM-02).
   */
  async verifyFamilyContact(
    actorId: string,
    schoolId: string,
    input: VerifyFamilyContactInput
  ): Promise<VerifyFamilyContactResult> {
    const verifRes = await this.pool.query(
      `SELECT * FROM app.guardian_contact_verifications 
       WHERE id = $1 AND school_id = $2`,
      [input.verificationId, schoolId]
    );
    if (verifRes.rows.length === 0) {
      throw new NotFoundError('Solicitud de verificación no encontrada en la institución');
    }
    const verif = verifRes.rows[0];

    if (verif.status !== 'PENDING') {
      throw new ConflictError(`La solicitud de verificación ya fue procesada (estado actual: ${verif.status})`);
    }

    const now = this.clock.now();
    if (new Date(verif.expires_at) < now) {
      await this.pool.query(
        `UPDATE app.guardian_contact_verifications SET status = 'EXPIRED' WHERE id = $1`,
        [input.verificationId]
      );
      throw new ValidationError('El código o token de verificación ha expirado');
    }

    const guardianRes = await this.pool.query(
      `SELECT * FROM app.guardians WHERE id = $1 AND school_id = $2`,
      [verif.guardian_id, schoolId]
    );
    if (guardianRes.rows.length === 0) {
      throw new NotFoundError('Apoderado no encontrado');
    }
    const guardian = guardianRes.rows[0];

    const today = this.clock.todaySchoolDay();
    const roleRes = await this.pool.query(
      `SELECT role FROM app.account_roles 
       WHERE account_id = $1 AND school_id = $2 
         AND valid_from <= $3 AND (valid_to IS NULL OR valid_to >= $3)`,
      [actorId, schoolId, today]
    );
    const roles = roleRes.rows.map((r: { role: string }) => r.role);
    const isAdmin = roles.includes('ADMIN');
    const isGuardian = roles.includes('GUARDIAN');

    if (!isAdmin && !isGuardian) {
      throw new ForbiddenError('No autorizado para verificar contactos');
    }

    if (!isAdmin && guardian.account_id !== actorId) {
      throw new ForbiddenError('No autorizado para verificar contacto de otro apoderado');
    }

    const isAssisted = isAdmin && input.assistanceReason && input.assistanceReason.trim().length >= 10;
    let codeMatched = false;

    if (input.verificationCode && input.verificationCode === verif.verification_code) {
      codeMatched = true;
    }

    if (!codeMatched && input.verificationToken) {
      const hashed = createHash('sha256').update(input.verificationToken).digest('hex');
      if (hashed === verif.verification_token_hash) {
        codeMatched = true;
      }
    }

    if (!codeMatched && !isAssisted) {
      throw new ValidationError('Código o token de verificación inválido');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE app.guardian_contact_verifications
         SET status = 'VERIFIED',
             verified_at = $1,
             assisted_by = COALESCE($2, assisted_by),
             assistance_reason = COALESCE($3, assistance_reason)
         WHERE id = $4`,
        [
          now,
          isAdmin ? actorId : null,
          isAssisted ? input.assistanceReason?.trim() : null,
          input.verificationId,
        ]
      );

      const field = verif.contact_type === 'PHONE' ? 'phone' : 'email';
      await client.query(
        `UPDATE app.guardians
         SET ${field} = $1,
             version = version + 1,
             updated_at = $2
         WHERE id = $3 AND school_id = $4`,
        [verif.new_value, now, verif.guardian_id, schoolId]
      );

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'FAMILY_CONTACT_VERIFIED', 'GUARDIAN', $3, $4, $5, $6, $7)`,
        [
          schoolId,
          actorId,
          verif.guardian_id,
          randomUUID(),
          isAssisted ? input.assistanceReason?.trim() : 'Verificación de contacto completada exitosamente',
          JSON.stringify({
            verificationId: input.verificationId,
            contactType: verif.contact_type,
            newValue: verif.new_value,
            assistedBy: isAdmin ? actorId : null,
          }),
          now,
        ]
      );

      await client.query('COMMIT');

      return {
        verificationId: input.verificationId,
        guardianId: verif.guardian_id,
        contactType: verif.contact_type,
        verifiedValue: verif.new_value,
        verifiedAt: now.toISOString(),
        status: 'VERIFIED',
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

