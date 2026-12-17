import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import type { AttendanceIntent } from '../supervision/attendance_ai_prompt.js';

export type WorkerRouteBucket =
  | 'telegram.webhook'
  | 'portal.telegram'
  | 'supervision.attendance_ai'
  | 'gate.confirm'
  | 'gate.closed_arrival'
  | 'gate.preview'
  | 'gate.other'
  | 'classroom.api'
  | 'auth.login'
  | 'auth.mfa'
  | 'credentials.api'
  | 'students.api'
  | 'families.api'
  | 'api.other'
  | 'static.asset'
  | 'app.page';

export type ScheduledTaskName =
  | 'gate-opening'
  | 'identity-mail'
  | 'telegram'
  | 'roster-photo-cleanup'
  | 'photo-imports';

const SAFE_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

export function classifyTelemetryRoute(pathname: string): WorkerRouteBucket {
  if (pathname === '/api/v1/integrations/telegram/webhook') return 'telegram.webhook';
  if (pathname === '/api/v1/portal/telegram') return 'portal.telegram';
  if (pathname === '/api/v1/supervision/attendance-ai') return 'supervision.attendance_ai';
  if (/^\/api\/v1\/gate\/previews\/[^/]+\/confirm$/.test(pathname)) return 'gate.confirm';
  if (pathname === '/api/v1/gate/closed-arrivals') return 'gate.closed_arrival';
  if (
    /^\/api\/v1\/gate\/previews\/[^/]+/.test(pathname) ||
    pathname === '/api/v1/gate/qr-previews' ||
    pathname === '/api/v1/gate/manual-previews'
  ) {
    return 'gate.preview';
  }
  if (pathname.startsWith('/api/v1/gate/')) return 'gate.other';
  if (pathname.startsWith('/api/v1/classroom/')) return 'classroom.api';
  if (pathname === '/api/v1/auth/login') return 'auth.login';
  if (pathname.startsWith('/api/v1/auth/mfa') || pathname === '/api/v1/auth/verify-mfa') return 'auth.mfa';
  if (pathname.startsWith('/api/v1/credentials')) return 'credentials.api';
  if (pathname.startsWith('/api/v1/students')) return 'students.api';
  if (pathname.startsWith('/api/v1/families')) return 'families.api';
  if (pathname.startsWith('/api/')) return 'api.other';
  if (pathname.startsWith('/_next/static/')) return 'static.asset';
  return 'app.page';
}

export function statusFamily(status: number): '2xx' | '3xx' | '4xx' | '5xx' | 'other' {
  if (status >= 200 && status < 300) return '2xx';
  if (status >= 300 && status < 400) return '3xx';
  if (status >= 400 && status < 500) return '4xx';
  if (status >= 500 && status < 600) return '5xx';
  return 'other';
}

export function recordWorkerDataPoint(
  env: CloudflareRuntimeEnv | undefined,
  point: { index: string; blobs: string[]; doubles: number[] }
): void {
  const dataset = env?.TELEMETRY;
  if (!dataset || typeof dataset.writeDataPoint !== 'function') return;
  try {
    dataset.writeDataPoint({
      indexes: [point.index.slice(0, 96)],
      blobs: point.blobs,
      doubles: point.doubles,
    });
  } catch {
    // Telemetry is strictly non-blocking and must never fail business operations.
  }
}

export function withWorkerHttpTelemetry(
  next: (request: Request, env: CloudflareRuntimeEnv, context?: unknown) => Promise<Response>
) {
  return async (request: Request, env: CloudflareRuntimeEnv, context?: unknown): Promise<Response> => {
    const startedAt = Date.now();
    let pathname = '/';
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      pathname = '/';
    }
    const bucket = classifyTelemetryRoute(pathname);
    const method = SAFE_METHODS.has(request.method) ? request.method : 'OTHER';

    try {
      const response = await next(request, env, context);
      const durationMs = Math.max(0, Date.now() - startedAt);
      recordWorkerDataPoint(env, {
        index: bucket,
        blobs: ['http', bucket, method, statusFamily(response.status)],
        doubles: [1, response.status, durationMs],
      });
      return response;
    } catch (error) {
      const durationMs = Math.max(0, Date.now() - startedAt);
      recordWorkerDataPoint(env, {
        index: bucket,
        blobs: ['http', bucket, method, 'exception'],
        doubles: [1, 500, durationMs],
      });
      throw error;
    }
  };
}

export function recordScheduledTelemetry(
  env: CloudflareRuntimeEnv | undefined,
  workerName: ScheduledTaskName,
  outcome: 'ok' | 'disabled' | 'error',
  durationMs: number
): void {
  recordWorkerDataPoint(env, {
    index: `scheduled.${workerName}`,
    blobs: ['scheduled', workerName, outcome],
    doubles: [1, Math.max(0, durationMs)],
  });
}

export function recordAiTelemetry(
  env: CloudflareRuntimeEnv | undefined,
  intent: AttendanceIntent,
  outcome: 'ok' | 'error',
  gatewayMode: 'gateway' | 'direct',
  durationMs: number
): void {
  recordWorkerDataPoint(env, {
    index: `ai.${intent}`,
    blobs: ['ai', intent, outcome, gatewayMode],
    doubles: [1, Math.max(0, durationMs)],
  });
}
