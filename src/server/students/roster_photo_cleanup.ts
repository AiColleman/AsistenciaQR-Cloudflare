import { randomUUID } from 'node:crypto';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';

const defaults = { poolFactory: createHyperdrivePool };

export async function processRosterPhotoCleanup(env: CloudflareRuntimeEnv, dependencies = defaults): Promise<Record<string, number | boolean>> {
  if (!env.HYPERDRIVE?.connectionString || !env.PHOTOS_BUCKET) return { disabled: true };
  const pool = dependencies.poolFactory(env.HYPERDRIVE.connectionString);
  const owner = randomUUID();
  try {
    const outcomes: Record<string, number> = {};
    const started = Date.now();
    for (let processed = 0; processed < 25 && Date.now() - started < 20_000; processed++) {
      const claim = await pool.query(`WITH candidate AS (
        SELECT id FROM app.student_photo_cleanup_jobs WHERE available_at<=clock_timestamp() AND (state='PENDING'
          OR (state='PROCESSING' AND lease_until<clock_timestamp()))
        ORDER BY created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED
      ) UPDATE app.student_photo_cleanup_jobs j SET state='PROCESSING',lease_owner=$1,
        lease_until=clock_timestamp()+interval '60 seconds',fence=j.fence+1,attempts=j.attempts+1,updated_at=clock_timestamp()
        FROM candidate c WHERE j.id=c.id RETURNING j.id,j.object_key,j.fence`, [owner]);
      const job = claim.rows[0];
      if (!job) break;
      try {
        await env.PHOTOS_BUCKET.delete(job.object_key);
      } catch {
        const result = await pool.query(`UPDATE app.student_photo_cleanup_jobs SET state='PENDING',lease_owner=NULL,lease_until=NULL,
          available_at=clock_timestamp() + (LEAST(3600,30*power(2,LEAST(attempts,7))) * interval '1 second'),updated_at=clock_timestamp()
          WHERE id=$1 AND lease_owner=$2 AND fence=$3 AND state='PROCESSING' AND lease_until>clock_timestamp()`, [job.id, owner, job.fence]);
        const status = result.rowCount ? 'retry' : 'leaseLost';
        outcomes[status] = (outcomes[status] || 0) + 1;
        if (!result.rowCount) break;
        continue;
      }
      const result = await pool.query(`UPDATE app.student_photo_cleanup_jobs SET state='DONE',lease_owner=NULL,lease_until=NULL,updated_at=clock_timestamp()
        WHERE id=$1 AND lease_owner=$2 AND fence=$3 AND state='PROCESSING' AND lease_until>clock_timestamp()`, [job.id, owner, job.fence]);
      const status = result.rowCount ? 'deleted' : 'leaseLost';
      outcomes[status] = (outcomes[status] || 0) + 1;
      if (!result.rowCount) break;
    }
    if (!outcomes.leaseLost) {
      await pool.query(`DELETE FROM app.student_photo_cleanup_jobs WHERE id IN (
        SELECT id FROM app.student_photo_cleanup_jobs WHERE state='DONE' ORDER BY updated_at,id LIMIT 100
        FOR UPDATE SKIP LOCKED
      ) AND state='DONE'`);
    }
    return outcomes;
  } finally {
    await pool.end();
  }
}
