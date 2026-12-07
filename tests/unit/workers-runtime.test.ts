import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  cfEnv: undefined as undefined | {
    HYPERDRIVE?: { connectionString: string };
    ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> };
  },
  scheduled: [] as Promise<unknown>[],
  clientsCreated: [] as Array<{
    connectionString: string;
    connected: boolean;
    ended: boolean;
    queries: unknown[];
    failQuery?: boolean;
  }>,
  failNextQuery: false,
}));

vi.mock('../../src/server/db/cloudflare_env.js', () => ({
  getCloudflareEnv: () => state.cfEnv,
  scheduleBackgroundTask: (promise: Promise<unknown>) => {
    state.scheduled.push(promise);
  },
}));

vi.mock('pg', () => {
  class FakePool {
    options: unknown;
    constructor(options: unknown) {
      this.options = options;
    }
    async connect() {
      return { query: async () => ({ rows: [] }), release: () => {} };
    }
    async query() {
      return { rows: [] };
    }
    async end() {}
  }

  class FakeClient {
    record: (typeof state.clientsCreated)[number];
    constructor(opts: { connectionString: string }) {
      this.record = {
        connectionString: opts.connectionString,
        connected: false,
        ended: false,
        queries: [],
      };
      state.clientsCreated.push(this.record);
    }
    async connect() {
      this.record.connected = true;
    }
    async query(sql: unknown, params?: unknown) {
      this.record.queries.push([sql, params]);
      if (state.failNextQuery) {
        state.failNextQuery = false;
        throw new Error('synthetic query error');
      }
      return { rows: [{ ok: 1 }], rowCount: 1 };
    }
    async end() {
      this.record.ended = true;
    }
  }

  return { Pool: FakePool, Client: FakeClient };
});

import { appPool, getAppPool } from '../../src/server/db/pool.js';
import { readPublicAssetText } from '../../src/server/utils/public_assets.js';

describe('Cloudflare Workers runtime adapters', () => {
  beforeEach(() => {
    state.cfEnv = undefined;
    state.scheduled = [];
    state.clientsCreated = [];
    state.failNextQuery = false;
  });

  it('uses singleton appPool outside Cloudflare Workers', () => {
    expect(getAppPool()).toBe(appPool);
  });

  it('uses request-scoped Hyperdrive clients and closes them on query and release', async () => {
    state.cfEnv = { HYPERDRIVE: { connectionString: 'postgres://hyperdrive.local/db' } };
    const pool = getAppPool();
    expect(pool).not.toBe(appPool);

    const res = await pool.query('SELECT $1::int AS ok', [1]);
    expect(res.rows[0]).toEqual({ ok: 1 });
    expect(state.clientsCreated).toHaveLength(1);
    expect(state.clientsCreated[0].connected).toBe(true);
    expect(state.clientsCreated[0].ended).toBe(true);

    state.failNextQuery = true;
    await expect(pool.query('SELECT 1')).rejects.toThrow('synthetic query error');
    expect(state.clientsCreated).toHaveLength(2);
    expect(state.clientsCreated[1].ended).toBe(true);

    const client = await pool.connect();
    await client.query('BEGIN');
    expect(state.clientsCreated[2].ended).toBe(false);
    client.release();
    await Promise.all(state.scheduled);
    expect(state.clientsCreated[2].ended).toBe(true);
  });

  it('reads public assets via ASSETS binding in Workers and from disk in Node', async () => {
    const htmlNode = await readPublicAssetText('landing/index.html');
    expect(htmlNode.toLowerCase()).toContain('<!doctype html');

    const fetchMock = vi.fn().mockResolvedValue(new Response('<html>workers-ok</html>', { status: 200 }));
    state.cfEnv = { ASSETS: { fetch: fetchMock } };
    const htmlWorkers = await readPublicAssetText('/login/index.html');
    expect(htmlWorkers).toBe('<html>workers-ok</html>');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
