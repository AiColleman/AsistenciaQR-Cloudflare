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
    let firstClaim = true;
    for (let processed = 0; processed < 25 && Date.now() - started < 20_000; processed++) {
      const bulk = firstClaim;
      firstClaim = false;
      const claim = await pool.query(`WITH candidate AS (
        SELECT id FROM app.student_photo_cleanup_jobs WHERE available_at<=clock_timestamp() AND (state='PENDING'
          OR (state='PROCESSING' AND lease_until<clock_timestamp()))
          ${bulk ? 'AND attempts=0' : ''}
        ORDER BY created_at,id LIMIT ${bulk ? 200 : 1} FOR UPDATE SKIP LOCKED
      ) UPDATE app.student_photo_cleanup_jobs j SET state='PROCESSING',lease_owner=$1,
        lease_until=clock_timestamp()+interval '60 seconds',fence=j.fence+1,attempts=j.attempts+1,updated_at=clock_timestamp()
        FROM candidate c WHERE j.id=c.id RETURNING j.id,j.object_key,j.fence`, [owner]);
      const jobs = claim.rows;
      if (!jobs.length) { if (bulk) continue; break; }
      if (jobs.length > 1) {
        const input = JSON.stringify(jobs.map((job: { id: string; fence: string }) => ({ id: job.id, fence: job.fence })));
        let succeeded = false;
        try {
          await env.PHOTOS_BUCKET.delete(jobs.map((job: { object_key: string }) => job.object_key));
          succeeded = true;
        } catch { /* Uncertain partial deletion: retry each key under its own lease. */ }
        const updated = await pool.query(`WITH claimed AS (SELECT * FROM jsonb_to_recordset($2::jsonb) AS x(id uuid,fence bigint))
          UPDATE app.student_photo_cleanup_jobs j SET state=${succeeded ? "'DONE'" : "'PENDING'"},lease_owner=NULL,lease_until=NULL,
            available_at=${succeeded ? 'j.available_at' : "clock_timestamp() + interval '30 seconds'"},updated_at=clock_timestamp()
          FROM claimed c WHERE j.id=c.id AND j.fence=c.fence AND j.lease_owner=$1 AND j.state='PROCESSING' AND j.lease_until>clock_timestamp()`, [owner, input]);
        const count = updated.rowCount ?? 0;
        const status = succeeded ? 'deleted' : 'retry';
        if (count) outcomes[status] = (outcomes[status] || 0) + count;
        if (count !== jobs.length) outcomes.leaseLost = (outcomes.leaseLost || 0) + jobs.length - count;
        if (outcomes.leaseLost) break;
        continue;
      }
      const job = jobs[0];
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
        SELECT id FROM app.student_photo_cleanup_jobs WHERE state='DONE' ORDER BY updated_at,id LIMIT 500
        FOR UPDATE SKIP LOCKED
      ) AND state='DONE'`);
    }
    return outcomes;
  } finally {
    await pool.end();
  }
}
