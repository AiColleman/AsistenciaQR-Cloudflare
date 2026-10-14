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

export interface PdfCardGenerator {
  generateCardPdf(params: PdfCardGeneratorParams): Promise<PdfCardArtifact>;
}

export interface IssueCredentialInput {
  studentId: string;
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

const defaultPdfGenerator: PdfCardGenerator = {
  async generateCardPdf(params) {
    const fakeContent = `PDF_CARD_CONTENT_${params.studentId}_${params.token}`;
    const checksum = createHash('sha256').update(fakeContent).digest('hex');
    return {
      artifactPath: `/storage/schools/${params.schoolId}/cards/${params.credentialId}.pdf`,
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

      // Revocar cualquier credencial activa previa para este estudiante
      await client.query(
        `UPDATE app.student_qr_credentials
         SET status = 'REVOKED',
             revoked_at = $1,
             revoked_by = $2,
             revocation_reason = 'Rotación por nueva emisión',
             version = version + 1,
             updated_at = $1
         WHERE school_id = $3 AND student_id = $4 AND status = 'ACTIVE'`,
        [now, actorId, schoolId, input.studentId]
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
         WHERE id = $4`,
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
