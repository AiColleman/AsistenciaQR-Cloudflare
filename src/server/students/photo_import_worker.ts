import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { AuthService } from '../auth/auth_service.js';
import { AppError, ConflictError, ForbiddenError, ValidationError } from '../contracts/errors.js';
import type { CloudflareRuntimeEnv, CloudflareR2BucketBinding } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';
import { SystemClock } from '../utils/clock.js';
import { extractPhotoEntry, type PhotoArchiveEntry } from './photo_import_archive.js';
import { sanitizeAndStripExif } from './image_sanitizer.js';
import { storeStudentPhotoInR2, studentPhotoKeys } from './photo_storage.js';
import { StudentTransactions } from './student_transactions.js';
import { dispatchPhotoImport } from './photo_import_service.js';
import { cleanOneMultipartAttempt } from './multipart_archive.js';

async function settleExhaustedClaims(pool: Pool, itemId?: string) {
  await pool.query(`UPDATE app.photo_import_items SET status='FAILED',error_code='ATTEMPTS_EXHAUSTED',retryable=FALSE,lease_owner=NULL,lease_until=NULL
    WHERE status='PROCESSING' AND attempts>=5 AND lease_until<=clock_timestamp() AND ($1::uuid IS NULL OR id=$1)`,[itemId??null]);
}

export async function processPhotoImportItem(pool: Pool, bucket: CloudflareR2BucketBinding, id: string, secret: string,
  sanitize = sanitizeAndStripExif): Promise<'DONE' | 'FAILED' | 'SKIPPED'> {
  await settleExhaustedClaims(pool,id);
  const owner = randomUUID();
  const claimed = (await pool.query(`UPDATE app.photo_import_items i SET status='PROCESSING',lease_owner=$2,
    lease_until=clock_timestamp()+interval '90 seconds',fence=i.fence+1,attempts=i.attempts+1
    FROM app.photo_import_jobs j WHERE i.id=$1 AND j.id=i.job_id AND j.status='COMMITTED' AND j.expires_at>clock_timestamp()
    AND i.attempts<5 AND (i.status='READY' OR (i.status='PROCESSING' AND i.lease_until<clock_timestamp()))
    RETURNING i.*,j.school_id,j.academic_year_id,j.actor_id,j.actor_epoch,j.archive_key,j.replace_existing`, [id, owner])).rows[0];
  if (!claimed) return 'SKIPPED';
  let keys: string[] = [], committed = false;
  try {
    const entry = claimed.entry as PhotoArchiveEntry;
    const source = await bucket.get(claimed.archive_key, { range: { offset: entry.offset, length: entry.length } });
    if (!source) throw new Error('SOURCE_UNAVAILABLE');
    const compressed = Buffer.from(await source.arrayBuffer());
    if (compressed.length !== entry.length) throw new ValidationError('La fotografía está dañada.');
    const image = await sanitize(extractPhotoEntry(compressed, entry));
    const photoId = randomUUID();
    const identity = (await pool.query(`SELECT document_type,document_number FROM app.students WHERE school_id=$1 AND id=$2`, [claimed.school_id, claimed.student_id])).rows[0];
    if (!identity) throw new ConflictError('El estudiante ya no está disponible.');
    const dni = identity.document_type === 'DNI' ? identity.document_number : null;
    const planned = studentPhotoKeys(claimed.school_id,claimed.student_id,1,photoId,image.mimeType,dni);
    keys = [planned.r2ImageKey,planned.r2ThumbnailKey];
    for (const key of keys) await pool.query(`INSERT INTO app.student_photo_cleanup_jobs(school_id,object_key,available_at)
      VALUES($1,$2,clock_timestamp()+interval '1 hour') ON CONFLICT DO NOTHING`,[claimed.school_id,key]);
    const stored = await storeStudentPhotoInR2({ bucket, schoolId: claimed.school_id, studentId: claimed.student_id,
      photoUuid: photoId, version: 1, mimeType: image.mimeType, dni, sanitizedBuffer: image.sanitizedBuffer, thumbnailBuffer: image.thumbnailBuffer });
    keys = [stored.r2ImageKey, stored.r2ThumbnailKey];
    const clock = new SystemClock(), tx = new StudentTransactions(pool, clock, new AuthService(pool, clock, secret));
    const outcome = await tx.run(claimed.actor_id, claimed.school_id, async client => {
      const live = (await client.query(`SELECT i.id FROM app.photo_import_items i JOIN app.photo_import_jobs j ON j.id=i.job_id
        WHERE i.id=$1 AND i.status='PROCESSING' AND i.lease_owner=$2 AND i.fence=$3 AND i.lease_until>clock_timestamp()
        AND j.status='COMMITTED' AND j.expires_at>clock_timestamp() FOR UPDATE OF i`, [id, owner, claimed.fence])).rowCount;
      if (!live) throw new ConflictError('El trabajo debe revisarse nuevamente.');
      const account = (await client.query('SELECT session_epoch FROM app.accounts WHERE id=$1 FOR SHARE', [claimed.actor_id])).rows[0];
      if (Number(account?.session_epoch) !== Number(claimed.actor_epoch) || !(await client.query('SELECT account_id FROM app.account_mfa WHERE account_id=$1 FOR SHARE', [claimed.actor_id])).rowCount) throw new ForbiddenError();
      const student = (await client.query(`SELECT id,document_type,document_number FROM app.students WHERE id=$1 AND school_id=$2 AND status='ACTIVE' FOR UPDATE`, [claimed.student_id, claimed.school_id])).rows[0];
      if (!student || !(await client.query(`SELECT id FROM app.enrollments WHERE student_id=$1 AND school_id=$2 AND academic_year_id=$3 FOR SHARE`, [claimed.student_id, claimed.school_id, claimed.academic_year_id])).rowCount) throw new ConflictError('La matrícula cambió.');
      if (student.document_type !== identity.document_type || student.document_number !== identity.document_number) throw new ConflictError('El documento cambió durante la carga.');
      const active = (await client.query(`SELECT id FROM app.student_photos WHERE student_id=$1 AND school_id=$2 AND status='ACTIVE'`, [student.id, claimed.school_id])).rows[0];
      if (!claimed.replace_existing && active) {
        await client.query(`UPDATE app.photo_import_items SET status='SKIPPED',error_code='EXISTING_PHOTO',lease_owner=NULL,lease_until=NULL WHERE id=$1`, [id]);
        return 'SKIPPED' as const;
      }
      if ((active?.id ?? null) !== claimed.expected_photo_id) throw new ConflictError('La fotografía cambió desde la revisión.');
      await client.query(`UPDATE app.student_photos SET status='SUPERSEDED' WHERE student_id=$1 AND school_id=$2 AND status='ACTIVE'`, [student.id, claimed.school_id]);
      await client.query(`INSERT INTO app.student_photos(id,school_id,student_id,file_hash,mime_type,byte_size,image_data,thumbnail_data,r2_image_key,r2_thumbnail_key,status,version,created_by)
        SELECT $1,$2,$3,$4,$5,$6,NULL,NULL,$7,$8,'ACTIVE',coalesce(max(version),0)+1,$9 FROM app.student_photos WHERE student_id=$3`,
      [photoId, claimed.school_id, student.id, createHash('sha256').update(image.sanitizedBuffer).digest('hex'), image.mimeType, image.byteSize, stored.r2ImageKey, stored.r2ThumbnailKey, claimed.actor_id]);
      await client.query(`INSERT INTO app.audit_events(school_id,actor_id,action,object_type,object_id,reason,details)
        VALUES($1,$2,'STUDENT_PHOTO_UPLOADED','STUDENT_PHOTO',$3,'Importación masiva de fotos',$4)`, [claimed.school_id, claimed.actor_id, photoId, JSON.stringify({ jobId: claimed.job_id })]);
      await client.query(`UPDATE app.photo_import_items SET status='DONE',error_code=NULL,retryable=FALSE,lease_owner=NULL,lease_until=NULL WHERE id=$1`, [id]);
      await client.query(`DELETE FROM app.student_photo_cleanup_jobs WHERE school_id=$1 AND object_key=ANY($2::text[])`,[claimed.school_id,keys]);
      return 'DONE' as const;
    });
    committed = outcome === 'DONE';
    return outcome;
  } catch (error) {
    const retryable = !(error instanceof AppError) || error.retryable;
    await pool.query(`UPDATE app.photo_import_items SET status='FAILED',error_code=$4,retryable=$5,lease_owner=NULL,lease_until=NULL
      WHERE id=$1 AND status='PROCESSING' AND lease_owner=$2 AND fence=$3`, [id, owner, claimed.fence, error instanceof AppError ? error.code : 'PROCESSING_UNAVAILABLE', retryable]);
    return 'FAILED';
  } finally {
    if (!committed && keys.length) {
      // Persist deletion before making the external call, so a storage outage cannot orphan attempts.
      for (const key of keys) await pool.query(`INSERT INTO app.student_photo_cleanup_jobs(school_id,object_key)
        SELECT $1,$2 WHERE NOT EXISTS(SELECT 1 FROM app.student_photos WHERE r2_image_key=$2 OR r2_thumbnail_key=$2) ON CONFLICT DO NOTHING`, [claimed.school_id, key]);
    }
  }
}

export async function maintainPhotoImports(env: CloudflareRuntimeEnv) {
  if (!env.HYPERDRIVE?.connectionString || !env.PHOTOS_BUCKET) return { disabled: true };
  const pool = createHyperdrivePool(env.HYPERDRIVE.connectionString);
  try {
    await settleExhaustedClaims(pool);
    for (let i=0; i<2; i++) if (!(await cleanOneMultipartAttempt(pool, env.PHOTOS_BUCKET))) break;
    await dispatchPhotoImport(pool, env.REPORTS_QUEUE);
    const expired = (await pool.query(`SELECT j.id,j.archive_key FROM app.photo_import_jobs j WHERE j.status<>'EXPIRED' AND j.archive_ready AND j.expires_at<=clock_timestamp()
      AND NOT EXISTS (SELECT 1 FROM app.student_photo_cleanup_jobs c WHERE c.school_id=j.school_id AND c.object_key=j.archive_key AND c.state='PROCESSING')
      AND NOT EXISTS(SELECT 1 FROM app.photo_import_items i WHERE i.job_id=j.id AND i.status='PROCESSING' AND i.lease_until>clock_timestamp()) ORDER BY j.expires_at LIMIT 1`)).rows[0];
    if (expired) {
      await env.PHOTOS_BUCKET.delete(expired.archive_key);
      await pool.query(`UPDATE app.photo_import_jobs SET status='EXPIRED' WHERE id=$1`, [expired.id]);
      await pool.query(`UPDATE app.photo_import_items SET status='FAILED',error_code='IMPORT_EXPIRED',retryable=FALSE,lease_owner=NULL,lease_until=NULL
        WHERE job_id=$1 AND status IN ('READY','PROCESSING')`,[expired.id]);
    }
    return { maintained: true };
  } finally { await pool.end(); }
}
