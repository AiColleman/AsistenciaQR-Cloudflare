import type { CloudflareR2BucketBinding } from '../db/cloudflare_env.js';
import type { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { ConflictError } from '../contracts/errors.js';

/** Each upload attempt owns a never-reused key; no part is sent before its upload ID is durable. */
export async function uploadMultipartArchive(pool: Pool, bucket: CloudflareR2BucketBinding, school: string, actor: string, jobId: string, bytes: Uint8Array): Promise<void> {
  const attemptId = randomUUID();
  const key = `photo-imports/${school}/${jobId}/${attemptId}/archive.zip`;
  const reserved = await pool.query(`INSERT INTO app.photo_archive_attempts(id,school_id,academic_year_id,job_id,object_key,state)
    SELECT $1,school_id,academic_year_id,id,$5,'INITIALIZING' FROM app.photo_import_jobs
    WHERE id=$2 AND school_id=$3 AND actor_id=$4 AND status='PREVIEWED' AND NOT archive_ready AND expires_at>clock_timestamp()
    RETURNING id`, [attemptId, jobId, school, actor, key]);
  if (!reserved.rowCount) throw new ConflictError('La importación ya no está disponible.');
  let upload: Awaited<ReturnType<CloudflareR2BucketBinding['createMultipartUpload']>> | undefined;
  try {
    upload = await bucket.createMultipartUpload(key, { httpMetadata: { contentType: 'application/zip', cacheControl: 'private, no-store' }, customMetadata: { writeId: attemptId } });
    const registered = await pool.query(`UPDATE app.photo_archive_attempts SET upload_id=$2,state='UPLOADING',updated_at=clock_timestamp()
      WHERE id=$1 AND state='INITIALIZING' RETURNING id`, [attemptId, upload.uploadId]);
    if (!registered.rowCount) {
      await upload.abort();
      throw new ConflictError('La carga fue cancelada.');
    }
    const part = await upload.uploadPart(1, bytes);
    const admitted = await pool.query(`UPDATE app.photo_archive_attempts SET state='COMPLETING',updated_at=clock_timestamp()
      WHERE id=$1 AND state='UPLOADING' RETURNING id`, [attemptId]);
    if (!admitted.rowCount) throw new ConflictError('La carga fue cancelada.');
    await upload.complete([part]);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const published = await client.query(`WITH accepted AS (
        UPDATE app.photo_archive_attempts SET state='READY',updated_at=clock_timestamp()
        WHERE id=$1 AND state='COMPLETING' RETURNING job_id,object_key
      ) UPDATE app.photo_import_jobs j SET archive_key=accepted.object_key,archive_ready=TRUE
        FROM accepted WHERE j.id=accepted.job_id AND j.school_id=$2 AND j.actor_id=$3 AND j.status='PREVIEWED' AND NOT j.archive_ready RETURNING j.id`, [attemptId, school, actor]);
      if (!published.rowCount) throw new ConflictError('La importación cambió durante la carga.');
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally { client.release(); }
  } catch (error) {
    await pool.query(`UPDATE app.photo_archive_attempts a SET state='ERASING',updated_at=clock_timestamp() WHERE a.id=$1
      AND NOT EXISTS (SELECT 1 FROM app.photo_import_jobs j WHERE j.id=a.job_id AND j.archive_ready AND j.archive_key=a.object_key)`, [attemptId]).catch(() => {});
    throw error;
  }
}

/** Settle a known upload before erasing its key. Never infer completion from a missing object. */
export async function settleMultipartBeforeDeletion(bucket: CloudflareR2BucketBinding, key: string, uploadId: string): Promise<void> {
  const upload = bucket.resumeMultipartUpload(key, uploadId);
  try {
    await upload.abort();
  } catch (error) {
    if (error instanceof Error && /\(10024\)$/.test(error.message)) {
      await bucket.delete(key);
      return;
    }
    throw error;
  }
  try {
    await upload.uploadPart(10000, new Uint8Array(1));
  } catch (error) {
    if (error instanceof Error && /\(10024\)$/.test(error.message)) {
      await bucket.delete(key);
      return;
    }
    throw error;
  }
  throw new Error('MULTIPART_TERMINAL_STATE_UNCONFIRMED');
}

/** Fenced cleanup of cancelled or abandoned attempts, with no storage calls inside a DB transaction. */
export async function cleanOneMultipartAttempt(pool: Pool, bucket: CloudflareR2BucketBinding): Promise<boolean> {
  const owner = randomUUID();
  const result = await pool.query(`WITH candidate AS (
    SELECT id FROM app.photo_archive_attempts
    WHERE (state='ERASING' OR (state IN ('INITIALIZING','UPLOADING','COMPLETING') AND updated_at < clock_timestamp()-interval '20 minutes'))
      AND (lease_until IS NULL OR lease_until<clock_timestamp()) ORDER BY updated_at,id LIMIT 1 FOR UPDATE SKIP LOCKED
  ) UPDATE app.photo_archive_attempts a SET state='ERASING',lease_owner=$1,lease_until=clock_timestamp()+interval '60 seconds'
    FROM candidate c WHERE a.id=c.id RETURNING a.id,a.object_key,a.upload_id`, [owner]);
  const attempt = result.rows[0];
  if (!attempt) return false;
  try {
    if (attempt.upload_id) await settleMultipartBeforeDeletion(bucket, attempt.object_key, attempt.upload_id);
    await pool.query(`DELETE FROM app.photo_archive_attempts WHERE id=$1 AND state='ERASING' AND lease_owner=$2 AND lease_until>clock_timestamp()`, [attempt.id, owner]);
  } catch (error) {
    await pool.query(`UPDATE app.photo_archive_attempts SET lease_owner=NULL,lease_until=NULL,updated_at=clock_timestamp()
      WHERE id=$1 AND state='ERASING' AND lease_owner=$2`, [attempt.id, owner]);
    throw error;
  }
  return true;
}
