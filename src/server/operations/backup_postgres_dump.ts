import { spawn } from 'node:child_process';
import type { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export interface PostgresSnapshotDumpOptions {
  executable: string;
  snapshot: string;
  host: string;
  port: number;
  database: string;
  user: string;
  password?: string;
  sslMode: 'verify-full' | 'disable';
  sslRootCertificate?: string;
}

/** The sink must stage and protect the output; a failure may leave partial bytes in it. */
export async function dumpPostgresSnapshot(options: PostgresSnapshotDumpOptions, output: Writable): Promise<void> {
  if (!options.executable || !options.host || !options.database || !options.user ||
      !Number.isInteger(options.port) || options.port < 1 || options.port > 65535 ||
      !/^[0-9A-Fa-f]+-[0-9A-Fa-f]+-[0-9]+$/.test(options.snapshot) ||
      !['verify-full', 'disable'].includes(options.sslMode) ||
      (options.sslMode === 'disable' && !['127.0.0.1', '::1'].includes(options.host))) {
    throw new Error('Invalid PostgreSQL backup configuration');
  }
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: process.env.NODE_ENV,
    SystemRoot: process.env.SystemRoot,
    TEMP: process.env.TEMP,
    TMP: process.env.TMP,
    PGHOST: options.host,
    PGPORT: String(options.port),
    PGDATABASE: options.database,
    PGUSER: options.user,
    PGSSLMODE: options.sslMode,
    PGCONNECT_TIMEOUT: '15',
  };
  if (options.password !== undefined) env.PGPASSWORD = options.password;
  if (options.sslRootCertificate !== undefined) env.PGSSLROOTCERT = options.sslRootCertificate;
  const child = spawn(options.executable, ['--format=custom', '--no-password', '--snapshot=' + options.snapshot], {
    env, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], timeout: 300_000,
  });
  const exited = new Promise<void>((resolve, reject) => {
    child.once('error', () => reject(new Error('PostgreSQL backup process failed')));
    child.once('close', code => code === 0 ? resolve() : reject(new Error('PostgreSQL backup process failed')));
  });
  const cancellation = new AbortController();
  const streamed = pipeline(child.stdout, output, { signal: cancellation.signal });
  try {
    await Promise.all([exited, streamed]);
  } catch {
    cancellation.abort();
    child.kill();
    await Promise.allSettled([exited, streamed]);
    throw new Error('PostgreSQL backup failed');
  }
}
