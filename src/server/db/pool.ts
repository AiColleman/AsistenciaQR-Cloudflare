import { Client, Pool, PoolClient, PoolConfig, QueryConfig, QueryResult, QueryResultRow } from 'pg';
import { getCloudflareEnv, scheduleBackgroundTask } from './cloudflare_env.js';

const appConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL || 'postgresql://asistencia_app:app_pass_local_dev@127.0.0.1:5432/asistencia_escolar_v3',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

const migrationConfig: PoolConfig = {
  connectionString: process.env.DATABASE_MIGRATION_URL || 'postgresql://asistencia_migrator:migrator_pass_local_dev@127.0.0.1:5432/asistencia_escolar_v3',
  max: 2,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
};

export const appPool = new Pool(appConfig);
export const migrationPool = new Pool(migrationConfig);

function resolveHyperdriveConnectionString(): string | undefined {
  return getCloudflareEnv()?.HYPERDRIVE?.connectionString;
}

async function openWorkersClient(explicitConnectionString?: string): Promise<Client> {
  const connectionString = explicitConnectionString ?? resolveHyperdriveConnectionString();
  if (!connectionString) {
    throw new Error('HYPERDRIVE binding connectionString is not available in the current request context.');
  }
  const client = new Client({ connectionString });
  try {
    await client.connect();
    return client;
  } catch (error) {
    await client.end().catch(() => {});
    throw error;
  }
}

export function createHyperdrivePool(explicitConnectionString?: string): Pool {
  return {
    totalCount: 0,
    idleCount: 0,
    waitingCount: 0,
    async query<R extends QueryResultRow = QueryResultRow>(
      textOrConfig: string | QueryConfig,
      values?: unknown[]
    ): Promise<QueryResult<R>> {
      const client = await openWorkersClient(explicitConnectionString);
      try {
        return await client.query<R>(textOrConfig as string, values);
      } finally {
        await client.end().catch(() => {});
      }
    },
    async connect(): Promise<PoolClient> {
      const client = await openWorkersClient(explicitConnectionString);
      let released = false;
      const rawEnd = client.end.bind(client);
      const poolClient = client as unknown as PoolClient;
      poolClient.release = () => {
        if (released) return;
        released = true;
        scheduleBackgroundTask(rawEnd().catch(() => {}));
      };
      return poolClient;
    },
    async end(): Promise<void> {},
    on() { return this; },
    once() { return this; },
    removeListener() { return this; },
  } as unknown as Pool;
}

const hyperdrivePool = createHyperdrivePool();

export function getAppPool(): Pool {
  if (resolveHyperdriveConnectionString()) {
    return hyperdrivePool;
  }
  return appPool;
}

export function getMigrationPool(): Pool {
  return migrationPool;
}

export async function checkConnection(pool: Pool = getAppPool()): Promise<boolean> {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT 1 as connected');
    return res.rows[0]?.connected === 1;
  } finally {
    client.release();
  }
}
