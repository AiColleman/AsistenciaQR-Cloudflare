import { describe, expect, it, vi } from 'vitest';
import type { CloudflareAnalyticsEngineDataPoint, CloudflareRuntimeEnv } from '../../src/server/db/cloudflare_env.js';
import {
  classifyTelemetryRoute,
  recordAiTelemetry,
  recordScheduledTelemetry,
  withWorkerHttpTelemetry,
} from '../../src/server/operations/worker_telemetry.js';
import { summarizeGateSeries } from '../../src/server/supervision/attendance_ai_aggregate.js';
import { runAttendanceAiAnalysis } from '../../src/server/supervision/attendance_ai_gateway.js';

describe('Zero-PII Cloudflare Workers Analytics Engine telemetry', () => {
  it('buckets dynamic URLs into fixed route names and never leaks UUIDs, DNIs, tokens, or query strings', async () => {
    const points: CloudflareAnalyticsEngineDataPoint[] = [];
    const env: CloudflareRuntimeEnv = {
      TELEMETRY: {
        writeDataPoint: (point) => {
          if (point) points.push(point);
        },
      },
    };

    expect(
      classifyTelemetryRoute(
        '/api/v1/gate/previews/a7fba1d0-0eae-45fb-b48c-3f14c7669980/confirm'
      )
    ).toBe('gate.confirm');
    expect(classifyTelemetryRoute('/api/v1/gate/qr-previews')).toBe('gate.preview');
    expect(classifyTelemetryRoute('/api/v1/gate/manual-previews')).toBe('gate.preview');
    expect(
      classifyTelemetryRoute('/api/v1/students/5842f859-0d9c-4443-9e87-5e4b677bdd46/photo')
    ).toBe('students.api');
    expect(classifyTelemetryRoute('/api/v1/integrations/telegram/webhook')).toBe(
      'telegram.webhook'
    );
    expect(classifyTelemetryRoute('/api/v1/supervision/attendance-ai')).toBe(
      'supervision.attendance_ai'
    );

    const handler = withWorkerHttpTelemetry(async () => new Response('ok', { status: 201 }));
    const res = await handler(
      new Request(
        'https://demo.controldeasistenciampb.art/api/v1/gate/previews/a7fba1d0-0eae-45fb-b48c-3f14c7669980/confirm?schoolId=d9e88e80-832f-406d-90ec-0340b69b4416&dni=00000118&token=secret-qr',
        { method: 'POST' }
      ),
      env
    );

    expect(res.status).toBe(201);
    expect(points).toHaveLength(1);
    expect(points[0]).toEqual({
      indexes: ['gate.confirm'],
      blobs: ['http', 'gate.confirm', 'POST', '2xx'],
      doubles: [1, 201, expect.any(Number)],
    });
    expect(JSON.stringify(points)).not.toMatch(
      /a7fba1d0|d9e88e80|00000118|secret-qr|schoolId|controldeasistenciampb/i
    );
  });

  it('records AI and scheduled cron telemetry and never breaks callers when TELEMETRY is absent or throws', async () => {
    const points: CloudflareAnalyticsEngineDataPoint[] = [];
    const env: CloudflareRuntimeEnv = {
      AI_ANALYSIS_ENABLED: 'true',
      AI_GATEWAY_ID: 'default',
      AI: { run: vi.fn().mockResolvedValue({ response: 'Resumen listo.' }) },
      TELEMETRY: {
        writeDataPoint: (point) => {
          if (point) points.push(point);
        },
      },
    };

    const aggregate = summarizeGateSeries({
      from: '2026-12-01',
      to: '2026-12-07',
      days: [
        {
          day: '2026-12-01',
          expected: 10,
          entries: 9,
          late: 1,
          primaryEntries: 5,
          secondaryEntries: 4,
          otherLevelEntries: 0,
        },
      ],
    });

    await expect(runAttendanceAiAnalysis(env, aggregate, 'summary')).resolves.toBe('Resumen listo.');
    recordScheduledTelemetry(env, 'gate-opening', 'ok', 42);
    recordAiTelemetry(undefined, 'late', 'error', 'direct', 15);

    expect(points).toEqual([
      {
        indexes: ['ai.summary'],
        blobs: ['ai', 'summary', 'ok', 'gateway'],
        doubles: [1, expect.any(Number)],
      },
      {
        indexes: ['scheduled.gate-opening'],
        blobs: ['scheduled', 'gate-opening', 'ok'],
        doubles: [1, 42],
      },
    ]);

    const brokenEnv: CloudflareRuntimeEnv = {
      TELEMETRY: {
        writeDataPoint: () => {
          throw new Error('analytics engine temporarily unavailable');
        },
      },
    };
    const safeHandler = withWorkerHttpTelemetry(async () => new Response('still-ok', { status: 200 }));
    const okRes = await safeHandler(
      new Request('https://demo.controldeasistenciampb.art/login'),
      brokenEnv
    );
    expect(okRes.status).toBe(200);
    expect(await okRes.text()).toBe('still-ok');
  });
});
