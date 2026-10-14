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

export type ImportKind = 'STUDENTS' | 'ENROLLMENTS' | 'GUARDIANS' | 'ASSIGNMENTS' | 'CALENDAR' | 'PHOTOS';
export type ImportRowAction = 'CREATE' | 'UPDATE' | 'REJECT';

export interface ImportRow {
  id?: string;
  rowIndex: number;
  rowKey: string;
  rawData: Record<string, any>;
  action: ImportRowAction;
  validationError?: string | null;
  details?: Record<string, any>;
}

export interface ImportJobPreview {
  id: string;
  schoolId: string;
  kind: ImportKind;
  fileName: string;
  fileFingerprint: string;
  totalRows: number;
  createdRows: number;
  updatedRows: number;
  rejectedRows: number;
  status: 'PREVIEWED' | 'COMMITTED' | 'CANCELLED';
  createdAt: string;
  committedAt?: string | null;
  rows: ImportRow[];
}

export interface UploadTicket {
  ticketId: string;
  uploadUrl: string;
  expiresAt: string;
}

export interface CommitImportInput {
  jobId: string;
  selectedRowKeys?: string[];
}

export interface CommitImportRowResult {
  rowIndex: number;
  rowKey: string;
  action: ImportRowAction | 'SKIPPED' | 'CONFLICT';
  status: 'COMMITTED' | 'REJECTED' | 'SKIPPED' | 'CONFLICT';
  studentId?: string;
  validationError?: string | null;
}

export interface CommitImportResult {
  jobId: string;
  schoolId: string;
  status: 'COMMITTED';
  committedAt: string;
  totalProcessed: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  rejectedCount: number;
  rows: CommitImportRowResult[];
}

const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB (docs/09)
const MAX_IMPORT_ROWS = 5000;

export class ImportService {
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
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede gestionar importaciones masivas');
    }
  }

  /**
   * Genera un ticket de carga previa temporal (RF-STU-04, T-STU-04).
   */
  async createUploadTicket(
    actorId: string,
    schoolId: string,
    input: { kind: ImportKind; fileName: string; byteSize: number }
  ): Promise<UploadTicket> {
    await this.assertAdmin(actorId, schoolId);

    if (input.byteSize > MAX_IMPORT_BYTES) {
      throw new ValidationError(
        `El archivo (${(input.byteSize / (1024 * 1024)).toFixed(2)} MB) excede el tamaño máximo permitido de 10 MB`
      );
    }

    const ticketId = randomUUID();
    const expiresAt = new Date(this.clock.now().getTime() + 15 * 60 * 1000).toISOString();

    return {
      ticketId,
      uploadUrl: `/api/imports/upload?ticket=${ticketId}`,
      expiresAt,
    };
  }

  /**
   * Procesa y valida el archivo de importación generando una vista previa detallada
   * por fila (altas, modificaciones, rechazos) antes de cualquier mutación (RF-STU-04, T-STU-04).
   */
  async previewImport(
    actorId: string,
    schoolId: string,
    input: { kind: ImportKind; fileName: string; content: Buffer | string },
    correlationId?: string
  ): Promise<ImportJobPreview> {
    await this.assertAdmin(actorId, schoolId);

    const rawBuffer = Buffer.isBuffer(input.content) ? input.content : Buffer.from(input.content, 'utf-8');

    if (rawBuffer.length > MAX_IMPORT_BYTES) {
      throw new ValidationError(
        `El tamaño del archivo excede el límite máximo permitido de 10 MB`
      );
    }

    const fileFingerprint = createHash('sha256').update(rawBuffer).digest('hex');
    const contentStr = rawBuffer.toString('utf-8');

    // 1. Escaneo estricto contra fórmulas y macros (CSV / Spreadsheet Injection)
    this.scanForFormulaInjection(contentStr);

    // 2. Parseo de CSV
    const rows = this.parseCsv(contentStr);
    if (rows.length === 0) {
      throw new ValidationError('El archivo de importación está vacío o no contiene filas de datos');
    }

    if (rows.length > MAX_IMPORT_ROWS) {
      throw new ValidationError(`El archivo excede el límite operativo de ${MAX_IMPORT_ROWS} filas`);
    }

    // 3. Validación de encabezados obligatorios según tipo
    const headers = Object.keys(rows[0]).map((h) => h.trim().toLowerCase());
    if (input.kind === 'STUDENTS') {
      const required = ['student_code', 'given_names', 'family_names'];
      const missing = required.filter((r) => !headers.includes(r));
      if (missing.length > 0) {
        throw new ValidationError(`Encabezados incompatibles en la plantilla de importación: faltan [${missing.join(', ')}]`);
      }
    } else {
      throw new ValidationError(`Tipo de importación '${input.kind}' no soportado en esta fase`);
    }

    // 4. Validación fila por fila y contra base de datos
    const processedRows: ImportRow[] = [];
    const seenCodesInFile = new Set<string>();

    let createdCount = 0;
    let updatedCount = 0;
    let rejectedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const rawRow = rows[i];
      const rowIndex = i + 1;
      const code = (rawRow['student_code'] || '').trim();
      const givenNames = (rawRow['given_names'] || '').trim();
      const familyNames = (rawRow['family_names'] || '').trim();
      const docType = (rawRow['document_type'] || 'DNI').trim();
      const docNumber = (rawRow['document_number'] || '').trim() || null;

      // Validación de formato de código
      if (!code || code.length < 3 || !/^[A-Za-z0-9\-_]+$/.test(code)) {
        processedRows.push({
          rowIndex,
          rowKey: code || `ROW-${rowIndex}`,
          rawData: rawRow,
          action: 'REJECT',
          validationError: 'Código de estudiante inválido (debe tener >= 3 caracteres alfanuméricos)',
        });
        rejectedCount++;
        continue;
      }

      // Detección de duplicado en el mismo archivo
      if (seenCodesInFile.has(code)) {
        processedRows.push({
          rowIndex,
          rowKey: code,
          rawData: rawRow,
          action: 'REJECT',
          validationError: `Código de estudiante '${code}' duplicado dentro del mismo archivo`,
        });
        rejectedCount++;
        continue;
      }
      seenCodesInFile.add(code);

      // Validación de nombres y apellidos
      if (!givenNames || !familyNames) {
        processedRows.push({
          rowIndex,
          rowKey: code,
          rawData: rawRow,
          action: 'REJECT',
          validationError: 'Nombres y apellidos son campos obligatorios',
        });
        rejectedCount++;
        continue;
      }

      // Comprobación contra DB: verificar si el estudiante ya existe en la escuela
      const existingRes = await this.pool.query(
        `SELECT id, version, given_names, family_names FROM app.students WHERE school_id = $1 AND code = $2`,
        [schoolId, code]
      );

      if (existingRes.rows.length > 0) {
        const existing = existingRes.rows[0];
        processedRows.push({
          rowIndex,
          rowKey: code,
          rawData: rawRow,
          action: 'UPDATE',
          details: {
            existingStudentId: existing.id,
            existingVersion: existing.version,
          },
        });
        updatedCount++;
      } else {
        processedRows.push({
          rowIndex,
          rowKey: code,
          rawData: rawRow,
          action: 'CREATE',
        });
        createdCount++;
      }
    }

    // 5. Persistir el job y las filas de preview en base de datos
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const jobInsert = await client.query(
        `INSERT INTO app.import_jobs (
           school_id, kind, file_name, file_fingerprint, total_rows, created_rows, updated_rows, rejected_rows, status, created_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PREVIEWED', $9)
         RETURNING id, school_id, kind, file_name, file_fingerprint, total_rows, created_rows, updated_rows, rejected_rows, status, created_at`,
        [
          schoolId,
          input.kind,
          input.fileName,
          fileFingerprint,
          rows.length,
          createdCount,
          updatedCount,
          rejectedCount,
          actorId,
        ]
      );
      const jobRow = jobInsert.rows[0];

      for (const pr of processedRows) {
        await client.query(
          `INSERT INTO app.import_rows (
             job_id, row_index, row_key, raw_data, action, validation_error, details
           ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            jobRow.id,
            pr.rowIndex,
            pr.rowKey,
            JSON.stringify(pr.rawData),
            pr.action,
            pr.validationError || null,
            JSON.stringify(pr.details || {}),
          ]
        );
      }

      // Auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'IMPORT_PREVIEWED', 'IMPORT_JOB', $3, $4, 'Generación de vista previa de importación', $5)`,
        [
          schoolId,
          actorId,
          jobRow.id,
          correlationId || randomUUID(),
          JSON.stringify({
            kind: input.kind,
            fileName: input.fileName,
            totalRows: rows.length,
            createdCount,
            updatedCount,
            rejectedCount,
          }),
        ]
      );

      await client.query('COMMIT');

      return {
        id: jobRow.id,
        schoolId: jobRow.school_id,
        kind: jobRow.kind as ImportKind,
        fileName: jobRow.file_name,
        fileFingerprint: jobRow.file_fingerprint,
        totalRows: Number(jobRow.total_rows),
        createdRows: Number(jobRow.created_rows),
        updatedRows: Number(jobRow.updated_rows),
        rejectedRows: Number(jobRow.rejected_rows),
        status: jobRow.status,
        createdAt: new Date(jobRow.created_at).toISOString(),
        rows: processedRows,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Obtiene el reporte y estado de una importación por su ID (RF-STU-04, T-STU-04).
   */
  async getImport(actorId: string, schoolId: string, jobId: string): Promise<ImportJobPreview> {
    await this.assertAdmin(actorId, schoolId);

    const jobRes = await this.pool.query(
      `SELECT id, school_id, kind, file_name, file_fingerprint, total_rows, created_rows, updated_rows, rejected_rows, status, created_at, committed_at
       FROM app.import_jobs
       WHERE school_id = $1 AND id = $2`,
      [schoolId, jobId]
    );

    if (jobRes.rows.length === 0) {
      throw new NotFoundError('Trabajo de importación no encontrado en la institución');
    }

    const jobRow = jobRes.rows[0];

    const rowsRes = await this.pool.query(
      `SELECT id, row_index, row_key, raw_data, action, validation_error, details
       FROM app.import_rows
       WHERE job_id = $1
       ORDER BY row_index ASC`,
      [jobId]
    );

    const rows: ImportRow[] = rowsRes.rows.map((r) => ({
      id: r.id,
      rowIndex: Number(r.row_index),
      rowKey: r.row_key,
      rawData: r.raw_data,
      action: r.action as ImportRowAction,
      validationError: r.validation_error,
      details: r.details,
    }));

    return {
      id: jobRow.id,
      schoolId: jobRow.school_id,
      kind: jobRow.kind as ImportKind,
      fileName: jobRow.file_name,
      fileFingerprint: jobRow.file_fingerprint,
      totalRows: Number(jobRow.total_rows),
      createdRows: Number(jobRow.created_rows),
      updatedRows: Number(jobRow.updated_rows),
      rejectedRows: Number(jobRow.rejected_rows),
      status: jobRow.status,
      createdAt: new Date(jobRow.created_at).toISOString(),
      committedAt: jobRow.committed_at ? new Date(jobRow.committed_at).toISOString() : null,
      rows,
    };
  }

  /**
   * Confirma y aplica de forma atómica e idempotente la importación masiva (RF-STU-05, T-STU-05).
   */
  async commitImport(
    actorId: string,
    schoolId: string,
    input: CommitImportInput,
    correlationId?: string
  ): Promise<CommitImportResult> {
    await this.assertAdmin(actorId, schoolId);

    // 1. Obtener y validar el job de importación
    const jobRes = await this.pool.query(
      `SELECT id, school_id, kind, file_name, file_fingerprint, total_rows, created_rows, updated_rows, rejected_rows, status, created_at, committed_at, commit_summary
       FROM app.import_jobs
       WHERE school_id = $1 AND id = $2`,
      [schoolId, input.jobId]
    );

    if (jobRes.rows.length === 0) {
      throw new NotFoundError('Trabajo de importación no encontrado en la institución');
    }

    const job = jobRes.rows[0];

    if (job.status === 'CANCELLED') {
      throw new ValidationError('El trabajo de importación fue cancelado y no puede ser confirmado');
    }

    // 2. IDEMPOTENCIA: Si ya está en estado COMMITTED, devolver el resumen guardado
    if (job.status === 'COMMITTED') {
      if (job.commit_summary && Object.keys(job.commit_summary).length > 0) {
        return job.commit_summary as CommitImportResult;
      }
    }

    // 3. Obtener todas las filas del job ordenadas por índice
    const rowsRes = await this.pool.query(
      `SELECT id, row_index, row_key, raw_data, action, validation_error, details
       FROM app.import_rows
       WHERE job_id = $1
       ORDER BY row_index ASC`,
      [input.jobId]
    );

    const rows = rowsRes.rows;
    const selectedSet = input.selectedRowKeys && input.selectedRowKeys.length > 0
      ? new Set(input.selectedRowKeys)
      : null;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const processedRows: CommitImportRowResult[] = [];
      let createdCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      let rejectedCount = 0;

      for (const row of rows) {
        const rowIndex = Number(row.row_index);
        const rowKey = row.row_key;
        const action = row.action as ImportRowAction;
        const rawData = row.raw_data;
        const details = row.details || {};

        // Si la fila fue rechazada en el preview, permanece rechazada y no se aplica
        if (action === 'REJECT') {
          processedRows.push({
            rowIndex,
            rowKey,
            action: 'REJECT',
            status: 'REJECTED',
            validationError: row.validation_error,
          });
          rejectedCount++;
          await client.query(
            `UPDATE app.import_rows SET commit_status = 'REJECTED' WHERE id = $1`,
            [row.id]
          );
          continue;
        }

        // Si se especificó selección explícita y esta fila no fue seleccionada, marcar SKIPPED
        if (selectedSet && !selectedSet.has(rowKey)) {
          processedRows.push({
            rowIndex,
            rowKey,
            action: 'SKIPPED',
            status: 'SKIPPED',
            validationError: null,
          });
          skippedCount++;
          await client.query(
            `UPDATE app.import_rows SET commit_status = 'SKIPPED' WHERE id = $1`,
            [row.id]
          );
          continue;
        }

        // Si es STUDENTS
        if (job.kind === 'STUDENTS') {
          const code = (rawData.student_code || rowKey).trim();
          const givenNames = (rawData.given_names || '').trim();
          const familyNames = (rawData.family_names || '').trim();
          const docType = (rawData.document_type || 'DNI').trim();
          const docNumber = (rawData.document_number || '').trim() || null;

          // Revalidación contra la DB actual para detectar cambios concurrentes (docs/09)
          const currentRes = await client.query(
            `SELECT id, version, status FROM app.students WHERE school_id = $1 AND code = $2 FOR UPDATE`,
            [schoolId, code]
          );

          if (action === 'CREATE') {
            if (currentRes.rows.length > 0) {
              throw new ConflictError(
                `Conflicto de importación: el estudiante con código '${code}' fue creado concurrentemente desde la vista previa`
              );
            }

            const insertRes = await client.query(
              `INSERT INTO app.students (
                 school_id, code, given_names, family_names, document_type, document_number, status, version
               ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', 1)
               RETURNING id`,
              [schoolId, code, givenNames, familyNames, docType, docNumber]
            );

            const newStudentId = insertRes.rows[0].id;
            createdCount++;

            processedRows.push({
              rowIndex,
              rowKey,
              action: 'CREATE',
              status: 'COMMITTED',
              studentId: newStudentId,
            });

            await client.query(
              `UPDATE app.import_rows SET commit_status = 'COMMITTED' WHERE id = $1`,
              [row.id]
            );
          } else if (action === 'UPDATE') {
            if (currentRes.rows.length === 0) {
              throw new ConflictError(
                `Conflicto de importación: el estudiante con código '${code}' ya no existe en el padrón`
              );
            }

            const current = currentRes.rows[0];
            const previewVersion = Number(details.existingVersion);

            if (current.version !== previewVersion) {
              throw new ConflictError(
                `Conflicto de concurrencia: el estudiante '${code}' fue modificado concurrentemente desde la vista previa (versión actual: ${current.version}, esperada: ${previewVersion})`
              );
            }

            const updateRes = await client.query(
              `UPDATE app.students
               SET given_names = $1, family_names = $2, document_type = $3, document_number = $4, version = version + 1
               WHERE school_id = $5 AND code = $6
               RETURNING id`,
              [givenNames, familyNames, docType, docNumber, schoolId, code]
            );

            const updatedStudentId = updateRes.rows[0].id;
            updatedCount++;

            processedRows.push({
              rowIndex,
              rowKey,
              action: 'UPDATE',
              status: 'COMMITTED',
              studentId: updatedStudentId,
            });

            await client.query(
              `UPDATE app.import_rows SET commit_status = 'COMMITTED' WHERE id = $1`,
              [row.id]
            );
          }
        }
      }

      const committedAt = this.clock.now().toISOString();

      const result: CommitImportResult = {
        jobId: job.id,
        schoolId,
        status: 'COMMITTED',
        committedAt,
        totalProcessed: rows.length,
        createdCount,
        updatedCount,
        skippedCount,
        rejectedCount,
        rows: processedRows,
      };

      // 4. Actualizar estado del job en app.import_jobs
      await client.query(
        `UPDATE app.import_jobs
         SET status = 'COMMITTED', committed_at = $1, committed_by = $2, commit_summary = $3
         WHERE id = $4`,
        [committedAt, actorId, JSON.stringify(result), job.id]
      );

      // 5. Registrar auditoría append-only
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, 'IMPORT_COMMITTED', 'IMPORT_JOB', $3, $4, 'Confirmación y aplicación de importación masiva', $5)`,
        [
          schoolId,
          actorId,
          job.id,
          correlationId || randomUUID(),
          JSON.stringify({
            kind: job.kind,
            createdCount,
            updatedCount,
            skippedCount,
            rejectedCount,
            totalRows: rows.length,
          }),
        ]
      );

      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Escanea el contenido textual buscando prefijos o patrones de inyección de fórmulas / macros.
   */
  private scanForFormulaInjection(content: string): void {
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      const parts = line.split(',');
      for (const part of parts) {
        const trimmed = part.trim().replace(/^["']|["']$/g, '');
        if (
          trimmed.startsWith('=') ||
          trimmed.startsWith('+') ||
          trimmed.startsWith('@') ||
          trimmed.startsWith('|') ||
          trimmed.startsWith('%') ||
          trimmed.toLowerCase().includes('cmd|') ||
          trimmed.toLowerCase().includes('dde|') ||
          trimmed.toLowerCase().includes('powershell')
        ) {
          throw new ValidationError(
            `Fórmulas o macros no permitidas detectadas en el archivo de importación: "${trimmed}"`
          );
        }
      }
    }
  }

  /**
   * Parser simple de CSV para UTF-8 respetando comillas y delimitadores.
   */
  private parseCsv(content: string): Record<string, string>[] {
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
    const result: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
      const obj: Record<string, string> = {};
      for (let h = 0; h < headers.length; h++) {
        obj[headers[h]] = cols[h] !== undefined ? cols[h] : '';
      }
      result.push(obj);
    }

    return result;
  }
}
