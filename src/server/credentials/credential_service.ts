import { Pool } from 'pg';
import { randomBytes, createHash, randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { AuthService } from '../auth/auth_service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../contracts/errors.js';

export interface PdfCardGeneratorParams {
  schoolId: string;
  studentId: string;
  credentialId: string;
  token: string;
}

export interface PdfCardArtifact {
  artifactPath: string;
  checksum: string;
}

export interface PdfBatchItemParam {
  studentId: string;
  credentialId: string;
}

export interface PdfBatchGeneratorParams {
  schoolId: string;
  batchId: string;
  sectionId?: string;
  items: PdfBatchItemParam[];
}

export interface PdfCardGenerator {
  generateCardPdf(params: PdfCardGeneratorParams): Promise<PdfCardArtifact>;
  generateBatchPdf?(params: PdfBatchGeneratorParams): Promise<PdfCardArtifact>;
}

export interface IssueCredentialInput {
  studentId: string;
  revocationReason?: string;
}

export interface IssuedCredentialResult {
  credentialId: string;
  studentId: string;
  token: string;
  tokenHash: string;
  status: 'ACTIVE';
  pdfArtifactPath: string;
  pdfChecksum: string;
  issuedAt: string;
}

export interface CredentialSummary {
  id: string;
  schoolId: string;
  studentId: string;
  status: 'PENDING' | 'ACTIVE' | 'REVOKED';
  tokenHash: string;
  pdfArtifactPath: string | null;
  pdfChecksum: string | null;
  issuedAt: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface TokenLookupResult {
  credentialId: string;
  studentId: string;
  schoolId: string;
  status: 'ACTIVE';
}

export interface GetCardInput {
  studentId: string;
}

export interface CardArtifactResult {
  credentialId: string;
  studentId: string;
  status: 'ACTIVE';
  pdfArtifactPath: string;
  pdfChecksum: string;
  issuedAt: string;
}

export interface CreateCardBatchInput {
  sectionId: string;
  reason?: string;
  forceReissue?: boolean;
}

export interface BatchItemResult {
  studentId: string;
  credentialId: string;
  reissued: boolean;
}

export interface CardBatchResult {
  batchId: string;
  schoolId: string;
  sectionId: string;
  totalStudents: number;
  status: 'COMPLETED' | 'FAILED';
  pdfArtifactPath: string;
  pdfChecksum: string;
  items: BatchItemResult[];
  createdAt: string;
}

export interface RevokeCredentialInput {
  credentialId?: string;
  studentId?: string;
  reason: string;
}

export interface ReplaceCredentialInput {
  studentId: string;
  reason: string;
}

export interface ValidatedScanCredential {
  credentialId: string;
  studentId: string;
  schoolId: string;
  status: 'ACTIVE';
}

const defaultPdfGenerator: PdfCardGenerator = {
  async generateCardPdf(params) {
    const fakeContent = `PDF_CARD_CONTENT_${params.studentId}_${params.token}`;
    const checksum = createHash('sha256').update(fakeContent).digest('hex');
    return {
      artifactPath: `/storage/schools/${params.schoolId}/cards/${params.credentialId}.pdf`,
      checksum,
    };
  },
  async generateBatchPdf(params) {
    const fakeContent = `BATCH_PDF_${params.batchId}_COUNT_${params.items.length}`;
    const checksum = createHash('sha256').update(fakeContent).digest('hex');
    return {
      artifactPath: `/storage/schools/${params.schoolId}/batches/${params.batchId}.pdf`,
      checksum,
    };
  },
};

export class CredentialService {
  private pool: Pool;
  private clock: Clock;
  private authService: AuthService;
  private pdfGenerator: PdfCardGenerator;

  constructor(
    pool: Pool,
    clock: Clock,
    authService: AuthService,
    pdfGenerator?: PdfCardGenerator
  ) {
    this.pool = pool;
    this.clock = clock;
    this.authService = authService;
    this.pdfGenerator = pdfGenerator || defaultPdfGenerator;
  }

  /**
   * Verifica que el usuario tenga rol ADMIN vigente en la escuela.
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar credenciales');
    }
  }

  /**
   * Emite una nueva credencial QR opaca con activación atómica tras verificar PDF (RF-QR-01).
   */
  async issueCredential(
    actorId: string,
    schoolId: string,
    input: IssueCredentialInput
  ): Promise<IssuedCredentialResult> {
    await this.assertAdmin(actorId, schoolId);

    // 1. Validar existencia y estado del estudiante
    const stuRes = await this.pool.query(
      `SELECT id, status FROM app.students WHERE id = $1 AND school_id = $2`,
      [input.studentId, schoolId]
    );
    if (stuRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }
    if (stuRes.rows[0].status !== 'ACTIVE') {
      throw new ValidationError('No se puede emitir credenciales para un estudiante inactivo');
    }

    // 2. Generar token opaco de 256 bits (32 bytes) y su hash SHA-256 (ADR-05)
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const now = this.clock.now();

    // 3. Registrar credencial inicial en estado PENDING
    const insertRes = await this.pool.query(
      `INSERT INTO app.student_qr_credentials (
         school_id, student_id, token_hash, status, version, created_at, updated_at, created_by
       ) VALUES ($1, $2, $3, 'PENDING', 1, $4, $4, $5)
       RETURNING id`,
      [schoolId, input.studentId, tokenHash, now, actorId]
    );
    const credentialId = insertRes.rows[0].id;

    // 4. Producir el artefacto PDF privado fuera de la transacción de base de datos
    let pdfArtifact: PdfCardArtifact;
    try {
      pdfArtifact = await this.pdfGenerator.generateCardPdf({
        schoolId,
        studentId: input.studentId,
        credentialId,
        token: rawToken,
      });

      if (!pdfArtifact.artifactPath || !pdfArtifact.checksum) {
        throw new Error('El artefacto PDF devuelto es inválido');
      }
    } catch (pdfErr) {
      // Si falla la generación del PDF, limpiar el registro PENDING y no mutar nada previo
      await this.pool.query(
        `DELETE FROM app.student_qr_credentials WHERE id = $1 AND status = 'PENDING'`,
        [credentialId]
      );
      throw pdfErr;
    }

    // 5. Commit atómico: Revocar credencial previa y activar la nueva
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Match deactivation's lock order: student first, then its credentials.
      const currentStudent = (await client.query(
        `SELECT status FROM app.students WHERE school_id=$1 AND id=$2 FOR UPDATE`,
        [schoolId, input.studentId]
      )).rows[0];
      if (!currentStudent) throw new NotFoundError('Estudiante no encontrado en la institución');
      if (currentStudent.status !== 'ACTIVE') throw new ValidationError('No se puede emitir credenciales para un estudiante inactivo');
      const pending = await client.query(
        `SELECT id FROM app.student_qr_credentials WHERE id=$1 AND school_id=$2 AND student_id=$3 AND status='PENDING' FOR UPDATE`,
        [credentialId, schoolId, input.studentId]
      );
      if (!pending.rowCount) throw new ConflictError('La credencial pendiente ya no está disponible.');

      // Revocar cualquier credencial activa previa para este estudiante
      const revReason = input.revocationReason || 'Rotación por nueva emisión';
      await client.query(
        `UPDATE app.student_qr_credentials
         SET status = 'REVOKED',
             revoked_at = $1,
             revoked_by = $2,
             revocation_reason = $5,
             version = version + 1,
             updated_at = $1
         WHERE school_id = $3 AND student_id = $4 AND status = 'ACTIVE'`,
        [now, actorId, schoolId, input.studentId, revReason]
      );

      // Activar la nueva credencial con su PDF verificado
      await client.query(
        `UPDATE app.student_qr_credentials
         SET status = 'ACTIVE',
             pdf_artifact_path = $1,
             pdf_checksum = $2,
             issued_at = $3,
             version = version + 1,
             updated_at = $3
         WHERE id = $4 AND status = 'PENDING'`,
        [pdfArtifact.artifactPath, pdfArtifact.checksum, now, credentialId]
      );

      // Registrar auditoría inmutable
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'QR_CREDENTIAL_ISSUED', 'STUDENT_QR_CREDENTIAL', $3, $4, 'Emisión de nueva credencial escolar QR', $5, $6)`,
        [
          schoolId,
          actorId,
          credentialId,
          randomUUID(),
          JSON.stringify({
            studentId: input.studentId,
            tokenHash,
            pdfArtifactPath: pdfArtifact.artifactPath,
            pdfChecksum: pdfArtifact.checksum,
          }),
          now,
        ]
      );

      await client.query('COMMIT');

      return {
        credentialId,
        studentId: input.studentId,
        token: rawToken,
        tokenHash,
        status: 'ACTIVE',
        pdfArtifactPath: pdfArtifact.artifactPath,
        pdfChecksum: pdfArtifact.checksum,
        issuedAt: now.toISOString(),
      };
    } catch (txErr) {
      await client.query('ROLLBACK');
      // A failed issuance never leaves a new pending token; already revoked history survives.
      await client.query(`DELETE FROM app.student_qr_credentials WHERE id=$1 AND status='PENDING'`, [credentialId]);
      throw txErr;
    } finally {
      client.release();
    }
  }

  /**
   * Obtiene la credencial actualmente activa de un estudiante.
   */
  async getActiveCredential(schoolId: string, studentId: string): Promise<CredentialSummary> {
    const res = await this.pool.query(
      `SELECT * FROM app.student_qr_credentials 
       WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
      [schoolId, studentId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('No se encontró credencial activa para el estudiante');
    }

    return this.mapRow(res.rows[0]);
  }

  /**
   * Resuelve la identidad del estudiante dado el token opaco escaneado (Puerta o Aula).
   */
  async lookupCredentialByToken(schoolId: string, rawToken: string): Promise<TokenLookupResult> {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const res = await this.pool.query(
      `SELECT id, student_id, school_id, status 
       FROM app.student_qr_credentials
       WHERE token_hash = $1 AND school_id = $2 AND status = 'ACTIVE'`,
      [tokenHash, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Credencial QR no encontrada, inactiva o revocada');
    }

    const row = res.rows[0];
    return {
      credentialId: row.id,
      studentId: row.student_id,
      schoolId: row.school_id,
      status: 'ACTIVE',
    };
  }

  /**
   * Obtiene y permite descargar/reimprimir el carnet vigente de un estudiante (RF-QR-02).
   * No rota el token ni altera el estado activo. Registra auditoría inmutable.
   */
  async getCard(
    actorId: string,
    schoolId: string,
    input: GetCardInput
  ): Promise<CardArtifactResult> {
    await this.assertAdmin(actorId, schoolId);

    // 1. Validar existencia del estudiante en la escuela
    const stuRes = await this.pool.query(
      `SELECT id, status FROM app.students WHERE id = $1 AND school_id = $2`,
      [input.studentId, schoolId]
    );
    if (stuRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }

    // 2. Obtener credencial activa con su artefacto PDF
    const credRes = await this.pool.query(
      `SELECT id, student_id, pdf_artifact_path, pdf_checksum, issued_at, status
       FROM app.student_qr_credentials
       WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
      [schoolId, input.studentId]
    );

    if (credRes.rows.length === 0) {
      throw new NotFoundError('No se encontró carnet activo para este estudiante');
    }

    const cred = credRes.rows[0];
    if (!cred.pdf_artifact_path || !cred.pdf_checksum) {
      throw new NotFoundError('El carnet activo no cuenta con archivo PDF disponible');
    }

    const now = this.clock.now();

    // 3. Auditoría inmutable de descarga / reimpresión
    await this.pool.query(
      `INSERT INTO app.audit_events (
         school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
       ) VALUES ($1, $2, 'CARD_DOWNLOADED', 'STUDENT_QR_CREDENTIAL', $3, $4, 'Descarga/reimpresión de carnet escolar', $5, $6)`,
      [
        schoolId,
        actorId,
        cred.id,
        randomUUID(),
        JSON.stringify({ studentId: input.studentId, credentialId: cred.id }),
        now,
      ]
    );

    return {
      credentialId: cred.id,
      studentId: cred.student_id,
      status: 'ACTIVE',
      pdfArtifactPath: cred.pdf_artifact_path,
      pdfChecksum: cred.pdf_checksum,
      issuedAt: new Date(cred.issued_at).toISOString(),
    };
  }

  /**
   * Genera un lote consolidado de carnets para una sección completa (RF-QR-02).
   * Si un estudiante ya posee una credencial ACTIVE y no se fuerza reemisión (forceReissue = false),
   * se compila su carnet vigente sin rotar el token. Solo emite para estudiantes sin carnet.
   */
  async createCardBatch(
    actorId: string,
    schoolId: string,
    input: CreateCardBatchInput
  ): Promise<CardBatchResult> {
    await this.assertAdmin(actorId, schoolId);

    // 1. Validar que la sección exista en la institución
    const secRes = await this.pool.query(
      `SELECT id, academic_year_id FROM app.sections WHERE id = $1 AND school_id = $2`,
      [input.sectionId, schoolId]
    );
    if (secRes.rows.length === 0) {
      throw new NotFoundError('Sección no encontrada en la institución');
    }

    // 2. Obtener estudiantes activamente matriculados en la sección
    const enrRes = await this.pool.query(
      `SELECT e.student_id 
       FROM app.enrollments e
       JOIN app.students s ON s.id = e.student_id
       WHERE e.school_id = $1 
         AND e.section_id = $2 
         AND e.status = 'ACTIVE'
         AND s.status = 'ACTIVE'
       ORDER BY s.family_names ASC, s.given_names ASC`,
      [schoolId, input.sectionId]
    );

    if (enrRes.rows.length === 0) {
      throw new ValidationError('La sección no tiene estudiantes activos matriculados para generar carnets');
    }

    const batchId = randomUUID();
    const batchItems: BatchItemResult[] = [];

    // 3. Procesar cada estudiante: reutilizar credencial activa o emitir nueva
    for (const row of enrRes.rows) {
      const studentId = row.student_id;

      // Buscar credencial activa existente
      const activeRes = await this.pool.query(
        `SELECT id FROM app.student_qr_credentials 
         WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
        [schoolId, studentId]
      );

      const hadExisting = activeRes.rows.length > 0;

      if (hadExisting && !input.forceReissue) {
        // Reutilizar credencial activa sin rotar token
        batchItems.push({
          studentId,
          credentialId: activeRes.rows[0].id,
          reissued: false,
        });
      } else {
        // Emitir nueva credencial (o rotar por forceReissue)
        const issued = await this.issueCredential(actorId, schoolId, { studentId });
        batchItems.push({
          studentId,
          credentialId: issued.credentialId,
          reissued: Boolean(hadExisting && input.forceReissue),
        });
      }
    }

    // 4. Generar el PDF consolidado del lote
    let pdfArtifact: PdfCardArtifact;
    if (this.pdfGenerator.generateBatchPdf) {
      pdfArtifact = await this.pdfGenerator.generateBatchPdf({
        schoolId,
        batchId,
        sectionId: input.sectionId,
        items: batchItems.map(b => ({ studentId: b.studentId, credentialId: b.credentialId })),
      });
    } else {
      const fakeContent = `BATCH_PDF_${batchId}_COUNT_${batchItems.length}`;
      const checksum = createHash('sha256').update(fakeContent).digest('hex');
      pdfArtifact = {
        artifactPath: `/storage/schools/${schoolId}/batches/${batchId}.pdf`,
        checksum,
      };
    }

    const now = this.clock.now();

    // 5. Persistir lote y sus ítems dentro de una transacción
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO app.card_batches (
           id, school_id, batch_type, section_id, total_students, pdf_artifact_path, pdf_checksum, status, created_at, created_by
         ) VALUES ($1, $2, 'SECTION', $3, $4, $5, $6, 'COMPLETED', $7, $8)`,
        [
          batchId,
          schoolId,
          input.sectionId,
          batchItems.length,
          pdfArtifact.artifactPath,
          pdfArtifact.checksum,
          now,
          actorId,
        ]
      );

      for (const item of batchItems) {
        await client.query(
          `INSERT INTO app.card_batch_items (
             batch_id, student_id, credential_id, reissued, created_at
           ) VALUES ($1, $2, $3, $4, $5)`,
          [batchId, item.studentId, item.credentialId, item.reissued, now]
        );
      }

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'CARD_BATCH_CREATED', 'CARD_BATCH', $3, $4, $5, $6, $7)`,
        [
          schoolId,
          actorId,
          batchId,
          randomUUID(),
          input.reason || 'Generación de lote de carnets por sección',
          JSON.stringify({
            sectionId: input.sectionId,
            totalStudents: batchItems.length,
            pdfArtifactPath: pdfArtifact.artifactPath,
            pdfChecksum: pdfArtifact.checksum,
          }),
          now,
        ]
      );

      await client.query('COMMIT');

      return {
        batchId,
        schoolId,
        sectionId: input.sectionId,
        totalStudents: batchItems.length,
        status: 'COMPLETED',
        pdfArtifactPath: pdfArtifact.artifactPath,
        pdfChecksum: pdfArtifact.checksum,
        items: batchItems,
        createdAt: now.toISOString(),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Revoca explícitamente una credencial QR con motivo justificado (RF-QR-03).
   * Invalida de inmediato el token para ambos contextos (puerta y aula).
   */
  async revokeCredential(
    actorId: string,
    schoolId: string,
    input: RevokeCredentialInput
  ): Promise<CredentialSummary> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.reason || input.reason.trim().length === 0) {
      throw new ValidationError('El motivo de revocación es obligatorio');
    }
    const cleanReason = input.reason.trim();

    let targetCredentialId = input.credentialId;
    let targetStudentId = input.studentId;

    if (targetCredentialId) {
      const credRes = await this.pool.query(
        `SELECT id, school_id, student_id, status FROM app.student_qr_credentials WHERE id = $1`,
        [targetCredentialId]
      );
      if (credRes.rows.length === 0 || credRes.rows[0].school_id !== schoolId) {
        throw new NotFoundError('Credencial no encontrada en la institución');
      }
      if (credRes.rows[0].status === 'REVOKED') {
        throw new ConflictError('La credencial ya se encuentra revocada');
      }
      targetStudentId = credRes.rows[0].student_id;
    } else if (targetStudentId) {
      const credRes = await this.pool.query(
        `SELECT id, school_id, student_id, status FROM app.student_qr_credentials 
         WHERE school_id = $1 AND student_id = $2 AND status = 'ACTIVE'`,
        [schoolId, targetStudentId]
      );
      if (credRes.rows.length === 0) {
        throw new NotFoundError('No se encontró credencial activa para revocar en este estudiante');
      }
      targetCredentialId = credRes.rows[0].id;
    } else {
      throw new ValidationError('Debe proporcionar credentialId o studentId para revocar la credencial');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const now = this.clock.now();

      const updateRes = await client.query(
        `UPDATE app.student_qr_credentials
         SET status = 'REVOKED',
             revoked_at = $1,
             revoked_by = $2,
             revocation_reason = $3,
             version = version + 1,
             updated_at = $1
         WHERE id = $4
         RETURNING *`,
        [now, actorId, cleanReason, targetCredentialId]
      );

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details, occurred_at
         ) VALUES ($1, $2, 'QR_CREDENTIAL_REVOKED', 'STUDENT_QR_CREDENTIAL', $3, $4, $5, $6, $7)`,
        [
          schoolId,
          actorId,
          targetCredentialId,
          randomUUID(),
          cleanReason,
          JSON.stringify({ studentId: targetStudentId, credentialId: targetCredentialId }),
          now,
        ]
      );

      await client.query('COMMIT');
      return this.mapRow(updateRes.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Repone una credencial escolar con un nuevo token opaco y nuevo PDF (RF-QR-03).
   * Revoca atómicamente la credencial anterior con el motivo indicado.
   */
  async replaceCredential(
    actorId: string,
    schoolId: string,
    input: ReplaceCredentialInput
  ): Promise<IssuedCredentialResult> {
    await this.assertAdmin(actorId, schoolId);

    if (!input.reason || input.reason.trim().length === 0) {
      throw new ValidationError('El motivo de reposición es obligatorio');
    }

    const stuRes = await this.pool.query(
      `SELECT id, status FROM app.students WHERE id = $1 AND school_id = $2`,
      [input.studentId, schoolId]
    );
    if (stuRes.rows.length === 0) {
      throw new NotFoundError('Estudiante no encontrado en la institución');
    }
    if (stuRes.rows[0].status !== 'ACTIVE') {
      throw new ValidationError('No se puede emitir reposición de credencial para un estudiante inactivo');
    }

    return this.issueCredential(actorId, schoolId, {
      studentId: input.studentId,
      revocationReason: input.reason.trim(),
    });
  }

  /**
   * Valida un token QR durante el proceso de escaneo o confirmación de preview (RF-QR-03).
   * Garantiza que si un token es revocado entre preview y confirmación,
   * se lance un ConflictError y la operación quede abortada sin producir registro de asistencia.
   */
  async validateCredentialForScan(
    schoolId: string,
    rawToken: string,
    expectedStudentId?: string
  ): Promise<ValidatedScanCredential> {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const res = await this.pool.query(
      `SELECT id, student_id, school_id, status 
       FROM app.student_qr_credentials
       WHERE token_hash = $1 AND school_id = $2`,
      [tokenHash, schoolId]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError('Credencial QR no encontrada');
    }

    const row = res.rows[0];

    if (row.status !== 'ACTIVE') {
      if (expectedStudentId) {
        throw new ConflictError(
          'El token QR fue revocado antes de la confirmación; operación cancelada sin producir registro'
        );
      }
      throw new ConflictError('La credencial QR se encuentra revocada o inactiva');
    }

    if (expectedStudentId && row.student_id !== expectedStudentId) {
      throw new ConflictError('El token QR no coincide con el estudiante esperado en el preview');
    }

    return {
      credentialId: row.id,
      studentId: row.student_id,
      schoolId: row.school_id,
      status: 'ACTIVE',
    };
  }

  private mapRow(r: any): CredentialSummary {
    return {
      id: r.id,
      schoolId: r.school_id,
      studentId: r.student_id,
      status: r.status,
      tokenHash: r.token_hash,
      pdfArtifactPath: r.pdf_artifact_path || null,
      pdfChecksum: r.pdf_checksum || null,
      issuedAt: r.issued_at ? new Date(r.issued_at).toISOString() : null,
      revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
      revocationReason: r.revocation_reason || null,
      version: Number(r.version),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }
}
