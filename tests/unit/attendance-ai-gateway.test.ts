import { describe, expect, it, vi } from 'vitest';
import { DependencyUnavailableError } from '../../src/server/contracts/errors.js';
import { summarizeGateSeries } from '../../src/server/supervision/attendance_ai_aggregate.js';
import {
  ATTENDANCE_AI_CACHE_TTL_SECONDS,
  ATTENDANCE_AI_MODEL,
  resolveAiGatewayOptions,
  runAttendanceAiAnalysis,
} from '../../src/server/supervision/attendance_ai_gateway.js';

const aggregate = summarizeGateSeries({
  from: '2026-12-01',
  to: '2026-12-07',
  days: [
    {
      day: '2026-12-01',
      expected: 480,
      entries: 452,
      late: 19,
      primaryEntries: 260,
      secondaryEntries: 192,
      otherLevelEntries: 0,
      primaryLate: 11,
      secondaryLate: 8,
      otherLevelLate: 0,
    },
  ],
});

describe('Workers AI Gateway routing', () => {
  it('routes Workers AI requests through AI Gateway with caching and bounded zero-PII metadata', async () => {
    const run = vi.fn().mockResolvedValue({ response: '  Se registraron 452 ingresos y 19 tardanzas.  ' });
    const answer = await runAttendanceAiAnalysis(
      {
        AI_ANALYSIS_ENABLED: 'true',
        AI_GATEWAY_ID: 'default',
        AI: { run },
      },
      aggregate,
      'monthly_max'
    );

    expect(answer).toBe('Se registraron 452 ingresos y 19 tardanzas.');
    expect(run).toHaveBeenCalledOnce();
    const [model, payload, options] = run.mock.calls[0];
    expect(model).toBe(ATTENDANCE_AI_MODEL);
    expect(payload.max_tokens).toBe(250);
    expect(options).toEqual({
      gateway: {
        id: 'default',
        skipCache: false,
        cacheTtl: ATTENDANCE_AI_CACHE_TTL_SECONDS,
        metadata: {
          app: 'asistencia-escolar-v3',
          intent: 'monthly_max',
        },
      },
    });
    expect(JSON.stringify(options)).not.toMatch(/school|student|dni|00000/i);
  });

  it('falls back cleanly to direct Workers AI invocation when AI_GATEWAY_ID is omitted or blank', async () => {
    const run = vi.fn().mockResolvedValue({ response: 'Resumen directo.' });
    const answer = await runAttendanceAiAnalysis(
      {
        AI_ANALYSIS_ENABLED: 'true',
        AI_GATEWAY_ID: '   ',
        AI: { run },
      },
      aggregate,
      'summary'
    );

    expect(answer).toBe('Resumen directo.');
    expect(run).toHaveBeenCalledOnce();
    expect(run.mock.calls[0]).toHaveLength(2);
    expect(resolveAiGatewayOptions(undefined, 'summary')).toBeUndefined();
    expect(resolveAiGatewayOptions('', 'summary')).toBeUndefined();
  });

  it('fails closed when AI is disabled, missing, misconfigured with an invalid gateway id, or returns an empty output', async () => {
    const run = vi.fn().mockResolvedValue({ response: '   ' });

    await expect(
      runAttendanceAiAnalysis({ AI_ANALYSIS_ENABLED: 'false', AI: { run } }, aggregate, 'summary')
    ).rejects.toBeInstanceOf(DependencyUnavailableError);

    await expect(
      runAttendanceAiAnalysis({ AI_ANALYSIS_ENABLED: 'true' }, aggregate, 'summary')
    ).rejects.toBeInstanceOf(DependencyUnavailableError);

    expect(() => resolveAiGatewayOptions('INVALID GATEWAY!', 'summary')).toThrow(DependencyUnavailableError);

    await expect(
      runAttendanceAiAnalysis(
        { AI_ANALYSIS_ENABLED: 'true', AI_GATEWAY_ID: 'INVALID GATEWAY!', AI: { run } },
        aggregate,
        'summary'
      )
    ).rejects.toBeInstanceOf(DependencyUnavailableError);
    expect(run).not.toHaveBeenCalled();

    await expect(
      runAttendanceAiAnalysis(
        { AI_ANALYSIS_ENABLED: 'true', AI_GATEWAY_ID: 'default', AI: { run } },
        aggregate,
        'summary'
      )
    ).rejects.toBeInstanceOf(DependencyUnavailableError);
  });
});
