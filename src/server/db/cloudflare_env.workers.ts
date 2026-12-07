import { env, waitUntil } from 'cloudflare:workers';
import type { CloudflareRuntimeEnv } from './cloudflare_env.js';

export function getCloudflareEnv(): CloudflareRuntimeEnv | undefined {
  return env as unknown as CloudflareRuntimeEnv;
}

export function scheduleBackgroundTask(promise: Promise<unknown>): void {
  waitUntil(promise);
}
