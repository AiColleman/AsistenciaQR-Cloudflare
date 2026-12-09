import type { Pool } from 'pg';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';
import { AuthService } from '../auth/auth_service.js';
import { StructureService } from '../structure/structure_service.js';
import { SystemClock } from '../utils/clock.js';
import { GateService } from './gate_service.js';

interface Dependencies {
  poolFactory: (connection: string) => Pool;
  serviceFactory: (pool: Pool, secret: string) => Pick<GateService, 'openDueGateDays'>;
}
const defaults: Dependencies = {
  poolFactory: createHyperdrivePool,
  serviceFactory: (pool, secret) => {
    const clock = new SystemClock();
    const auth = new AuthService(pool, clock, secret);
    return new GateService(pool, clock, auth, new StructureService(pool, clock, auth));
  },
};

export async function processScheduledGateOpening(env: CloudflareRuntimeEnv, dependencies = defaults) {
  if (!env.HYPERDRIVE?.connectionString || typeof env.SESSION_SECRET !== 'string' || env.SESSION_SECRET.length < 32) {
    throw new Error('GATE_RUNTIME_CONFIG_INVALID');
  }
  const pool = dependencies.poolFactory(env.HYPERDRIVE.connectionString);
  try {
    return await dependencies.serviceFactory(pool, env.SESSION_SECRET).openDueGateDays();
  } finally { await pool.end(); }
}
