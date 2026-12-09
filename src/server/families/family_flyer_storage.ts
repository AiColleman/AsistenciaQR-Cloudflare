import { createHash } from 'node:crypto';
import type { Pool } from 'pg';
import type { CloudflareR2BucketBinding } from '../db/cloudflare_env.js';
import { DependencyUnavailableError, NotFoundError } from '../contracts/errors.js';
import { openFamilyFlyerPdf } from './family_flyer_batch.js';

export interface FamilyFlyerArtifactRow {
  encrypted_pdf: Buffer | null;
  r2_object_key: string | null;
  r2_checksum: string | null;
}

/** Runs only after the issuance/idempotency transaction has committed.
 * Neon retains the encrypted staging bytes until a verified R2 copy is adopted.
 * Repeated attempts write identical ciphertext to the same content-addressed key.
 */
export async function loadFamilyFlyerArtifact(
  pool: Pool, bucket: CloudflareR2BucketBinding | undefined,
  schoolId: string, yearId: string, batchId: string,
  row: FamilyFlyerArtifactRow, secret: string | undefined,
): Promise<Buffer> {
  if (!bucket) {
    if (row.r2_object_key || !row.encrypted_pdf) throw new DependencyUnavailableError();
    return openFamilyFlyerPdf(row.encrypted_pdf, secret, schoolId, batchId);
  }
  const checksum = row.r2_checksum ?? (row.encrypted_pdf && createHash('sha256').update(row.encrypted_pdf).digest('hex'));
  if (!checksum || !/^[a-f0-9]{64}$/.test(checksum)) throw new DependencyUnavailableError();
  const key = `family-flyers/${schoolId}/${yearId}/${batchId}-${checksum}.enc`;
  if (row.r2_object_key && row.r2_object_key !== key) throw new NotFoundError();
  if (!row.r2_object_key) {
    if (!row.encrypted_pdf) throw new DependencyUnavailableError();
    await bucket.put(key, row.encrypted_pdf, {
      httpMetadata: { contentType: 'application/octet-stream', cacheControl: 'private, no-store' },
    });
  }
  const stored = await bucket.get(key);
  if (!stored) throw new DependencyUnavailableError();
  const ciphertext = Buffer.from(await stored.arrayBuffer());
  if (createHash('sha256').update(ciphertext).digest('hex') !== checksum) throw new DependencyUnavailableError();
  // Authenticate the encryption envelope before removing the only staged copy.
  const pdf = openFamilyFlyerPdf(ciphertext, secret, schoolId, batchId);
  if (!row.r2_object_key) {
    const adopted = await pool.query(
      `UPDATE app.family_flyer_batches SET r2_object_key=$4,r2_checksum=$5,encrypted_pdf=NULL
       WHERE id=$1 AND school_id=$2 AND academic_year_id=$3 AND encrypted_pdf=$6
         AND r2_object_key IS NULL AND expires_at>clock_timestamp() RETURNING id`,
      [batchId, schoolId, yearId, key, checksum, row.encrypted_pdf],
    );
    if (!adopted.rowCount) {
      // A concurrent retry may have adopted the same immutable artifact already.
      const winner = await pool.query(
        `SELECT id FROM app.family_flyer_batches WHERE id=$1 AND school_id=$2 AND academic_year_id=$3
           AND r2_object_key=$4 AND r2_checksum=$5 AND expires_at>clock_timestamp()`,
        [batchId, schoolId, yearId, key, checksum],
      );
      if (!winner.rowCount) throw new NotFoundError();
    }
  }
  return pdf;
}
