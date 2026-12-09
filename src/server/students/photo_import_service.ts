import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { AuthService } from '../auth/auth_service.js';
import { ConflictError, NotFoundError, ValidationError } from '../contracts/errors.js';
import type { CloudflareR2BucketBinding, CloudflareQueueBinding } from '../db/cloudflare_env.js';
import type { Clock } from '../utils/clock.js';
import { StudentTransactions, type StudentMutationContext } from './student_transactions.js';
import { indexPhotoArchive, photoIdentifiers } from './photo_import_archive.js';
import { uploadMultipartArchive } from './multipart_archive.js';

export interface PhotoImportMessage { kind: 'PHOTO_IMPORT'; itemId: string }
export interface PhotoImportInput { academicYearId: string; replaceExisting: boolean; archive: Buffer; mapping?: { name: string; bytes: Buffer } }
export interface PhotoImportAction { action: 'confirm' | 'retry'; previewToken?: string; confirmedCount?: number }

async function roster(client: PoolClient, school: string, year: string) {
  const exists = await client.query('SELECT id FROM app.academic_years WHERE id=$1 AND school_id=$2', [year, school]);
  if (!exists.rowCount) throw new NotFoundError('No se encontró el año lectivo.');
  return (await client.query(`SELECT s.id,s.code,s.document_type,s.document_number,s.given_names,s.family_names,s.version,
    (SELECT id FROM app.student_photos p WHERE p.student_id=s.id AND p.school_id=$1 AND p.status='ACTIVE') AS photo_id
    FROM app.students s WHERE s.school_id=$1 AND s.status='ACTIVE' AND EXISTS
    (SELECT 1 FROM app.enrollments e WHERE e.student_id=s.id AND e.school_id=$1 AND e.academic_year_id=$2) ORDER BY s.id`, [school, year])).rows;
}
const fingerprint = (rows: unknown[]) => createHash('sha256').update(JSON.stringify(rows)).digest('hex');

export class PhotoImportService {
  private tx: StudentTransactions;
  constructor(private pool: Pool, private clock: Clock, auth: AuthService, private secret: string, private bucket: CloudflareR2BucketBinding) {
    this.tx = new StudentTransactions(pool, clock, auth);
  }
  private token(id: string, hash: string) { return createHmac('sha256', this.secret).update(`photo-import:${id}:${hash}`).digest('hex'); }

  async preview(actor: string, school: string, input: PhotoImportInput, context: StudentMutationContext) {
    const entries = indexPhotoArchive(input.archive), identifiers = photoIdentifiers(entries, input.mapping);
    const id = randomUUID(), key = `photo-imports/${school}/${id}/archive.zip`;
      const result = await this.tx.run(actor, school, async client => {
        await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [`structure:${school}`]);
        const students = await roster(client, school, input.academicYearId), hash = fingerprint(students);
        const candidates = new Map<string, typeof students>();
        for (const s of students) for (const identifier of s.document_type === 'DNI' && /^[0-9]{8}$/.test(s.document_number ?? '') ? [s.document_number] : []) {
          const list = candidates.get(identifier) ?? []; list.push(s); candidates.set(identifier, list);
        }
        const matches = entries.map(entry => { const hits = candidates.get(identifiers.get(entry.name) ?? '') ?? []; return { entry, hits }; });
        const frequency = new Map<string, number>();
        for (const m of matches) if (m.hits.length === 1) frequency.set(m.hits[0].id, (frequency.get(m.hits[0].id) ?? 0) + 1);
        const missing = students.filter(s => !frequency.has(s.id)).length;
        await client.query(`INSERT INTO app.photo_import_jobs(id,school_id,academic_year_id,actor_id,actor_epoch,replace_existing,archive_key,snapshot_hash,missing_count,archive_protocol)
          SELECT $1,$2,$3,$4,session_epoch,$5,$6,$7,$8,'MULTIPART' FROM app.accounts WHERE id=$4`, [id, school, input.academicYearId, actor, input.replaceExisting, key, hash, missing]);
        const values = matches.map(({ entry, hits }) => {
          const student = hits.length === 1 ? hits[0] : undefined;
          const error = !hits.length ? 'NO_MATCH' : hits.length > 1 ? 'AMBIGUOUS_IDENTIFIER' : frequency.get(student!.id)! > 1 ? 'DUPLICATE_STUDENT' : undefined;
          const status = error ? 'REJECTED' : student?.photo_id && !input.replaceExisting ? 'SKIPPED' : 'READY';
          return { id: randomUUID(), job_id: id, student_id: student?.id ?? null, expected_photo_id: student?.photo_id ?? null, file_name: entry.name, entry, status, error_code: error ?? (status === 'SKIPPED' ? 'EXISTING_PHOTO' : null) };
        });
        await client.query(`INSERT INTO app.photo_import_items(id,job_id,student_id,expected_photo_id,file_name,entry,status,error_code)
          SELECT id,job_id,student_id,expected_photo_id,file_name,entry,status,error_code FROM jsonb_to_recordset($1::jsonb)
          AS x(id uuid,job_id uuid,student_id uuid,expected_photo_id uuid,file_name text,entry jsonb,status text,error_code text)`, [JSON.stringify(values)]);
        return { id };
      }, context);
      // Reserve a durable expiration record before storing bytes. Replaying an upload can
      // complete a failed R2 write without creating abandoned source objects.
      const storedJob = (await this.pool.query('SELECT archive_key,status,archive_ready,expires_at>clock_timestamp() AS unexpired FROM app.photo_import_jobs WHERE id=$1 AND school_id=$2 AND actor_id=$3', [result.id,school,actor])).rows[0];
      if (!storedJob) throw new ConflictError('La importación ya no existe. Vuelve a cargar el archivo.');
      if (storedJob.status === 'PREVIEWED' && !storedJob.archive_ready) {
        if (!storedJob.unexpired) throw new ConflictError('La importación venció. Inicia otra carga.');
        await uploadMultipartArchive(this.pool, this.bucket, school, actor, result.id, new Uint8Array(input.archive));
      }
      return await this.status(actor, school, result.id);
  }

  async status(actor: string, school: string, id: string) {
    return this.tx.run(actor, school, async client => {
      const job = (await client.query(`SELECT id,academic_year_id,replace_existing,status,archive_ready,snapshot_hash,missing_count,expires_at
        FROM app.photo_import_jobs WHERE id=$1 AND school_id=$2 AND actor_id=$3`, [id, school, actor])).rows[0];
      if (!job) throw new NotFoundError();
      const items = (await client.query(`SELECT i.id,i.file_name,i.status,i.error_code,i.retryable,s.code,s.given_names,s.family_names
        FROM app.photo_import_items i LEFT JOIN app.students s ON s.id=i.student_id AND s.school_id=$2 WHERE i.job_id=$1 ORDER BY i.file_name`, [id, school])).rows;
      const counts: Record<string, number> = {};
      for (const row of items) counts[row.status] = (counts[row.status] ?? 0) + 1;
      return { id, academicYearId: job.academic_year_id, replaceExisting: job.replace_existing, status: job.status,
        archiveReady:job.archive_ready, expiresAt: new Date(job.expires_at).toISOString(), missingCount: job.missing_count, counts, items,
        ...(job.status === 'PREVIEWED' && job.archive_ready ? { previewToken: this.token(id, job.snapshot_hash) } : {}) };
    });
  }

  async act(actor: string, school: string, id: string, input: PhotoImportAction, context: StudentMutationContext) {
    return this.tx.run(actor, school, async client => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [`structure:${school}`]);
      const job = (await client.query(`SELECT * FROM app.photo_import_jobs WHERE id=$1 AND school_id=$2 AND actor_id=$3 FOR UPDATE`, [id, school, actor])).rows[0];
      if (!job) throw new NotFoundError();
      if (!job.archive_ready) throw new ConflictError('La carga del ZIP no terminó. Repite la carga con la misma clave.');
      if (new Date(job.expires_at).getTime() <= this.clock.now().getTime()) throw new ConflictError('La importación venció. Vuelve a cargar el ZIP.');
      if (input.action === 'retry') {
        if (job.status !== 'COMMITTED') throw new ConflictError('Primero confirma la importación.');
        await client.query(`UPDATE app.photo_import_items SET status='READY',error_code=NULL,dispatch_after=clock_timestamp() WHERE job_id=$1 AND status='FAILED' AND retryable AND attempts<5`, [id]);
      } else {
        if (job.status !== 'PREVIEWED') throw new ConflictError('La importación ya fue confirmada.');
        const actual = Buffer.from(input.previewToken ?? ''), expected = Buffer.from(this.token(id, job.snapshot_hash));
        if (actual.length !== expected.length || !timingSafeEqual(actual, expected) || fingerprint(await roster(client, school, job.academic_year_id)) !== job.snapshot_hash) throw new ConflictError('El padrón o las fotos cambiaron. Vuelve a cargar y revisar el ZIP.');
        const count = Number((await client.query(`SELECT count(*) FROM app.photo_import_items WHERE job_id=$1 AND status='READY'`, [id])).rows[0].count);
        if (!count || count !== input.confirmedCount) throw new ValidationError('Confirma la cantidad de fotografías que se procesarán.');
        await client.query(`UPDATE app.photo_import_jobs SET status='COMMITTED',expires_at=clock_timestamp()+interval '72 hours' WHERE id=$1`, [id]);
      }
      await client.query(`INSERT INTO app.audit_events(school_id,actor_id,action,object_type,object_id,reason,details)
        VALUES($1,$2,'PHOTO_IMPORT_CONFIRMED','PHOTO_IMPORT',$3,'Importación masiva de fotos',$4)`, [school, actor, id, JSON.stringify({ action: input.action })]);
      return { id, status: 'COMMITTED' };
    }, context);
  }
}

export async function dispatchPhotoImport(pool: Pool, queue: CloudflareQueueBinding | undefined, jobId?: string) {
  if (!queue?.sendBatch) return;
  const rows = (await pool.query(`WITH candidates AS (SELECT i.id FROM app.photo_import_items i JOIN app.photo_import_jobs j ON j.id=i.job_id
    WHERE j.status='COMMITTED' AND j.expires_at>clock_timestamp() AND i.attempts<5 AND i.dispatch_after<=clock_timestamp() AND (i.status='READY' OR (i.status='PROCESSING' AND i.lease_until<clock_timestamp()))
    AND ($1::uuid IS NULL OR j.id=$1) ORDER BY j.created_at,i.id LIMIT 1000 FOR UPDATE OF i SKIP LOCKED)
    UPDATE app.photo_import_items i SET dispatch_after=clock_timestamp()+interval '5 minutes' FROM candidates c WHERE i.id=c.id RETURNING i.id`, [jobId ?? null])).rows;
  for (let offset = 0; offset < rows.length; offset += 100) await queue.sendBatch(rows.slice(offset, offset + 100).map(row => ({ body: { kind: 'PHOTO_IMPORT', itemId: row.id } satisfies PhotoImportMessage })));
}
