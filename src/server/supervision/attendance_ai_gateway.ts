import { DependencyUnavailableError } from '../contracts/errors.js';
import type { CloudflareAiRunOptions, CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { recordAiTelemetry } from '../operations/worker_telemetry.js';
import type { summarizeGateSeries } from './attendance_ai_aggregate.js';
import { buildAttendanceAiPrompt, type AttendanceIntent } from './attendance_ai_prompt.js';

export const ATTENDANCE_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
export const ATTENDANCE_AI_CACHE_TTL_SECONDS = 3600;

const AI_GATEWAY_ID_PATTERN = /^[a-z0-9_]+(?:-[a-z0-9_]+)*$/;

export function resolveAiGatewayOptions(
  rawGatewayId: unknown,
  intent: AttendanceIntent
): CloudflareAiRunOptions | undefined {
  if (rawGatewayId === undefined || rawGatewayId === null) {
    return undefined;
  }
  if (typeof rawGatewayId !== 'string') {
    throw new DependencyUnavailableError('La configuración de AI Gateway no es válida.');
  }
  const id = rawGatewayId.trim();
  if (!id) {
    return undefined;
  }
  if (id.length > 64 || !AI_GATEWAY_ID_PATTERN.test(id)) {
    throw new DependencyUnavailableError('La configuración de AI Gateway no es válida.');
  }
  return {
    gateway: {
      id,
      skipCache: false,
      cacheTtl: ATTENDANCE_AI_CACHE_TTL_SECONDS,
      metadata: {
        app: 'asistencia-escolar-v3',
        intent,
      },
    },
  };
}

export async function runAttendanceAiAnalysis(
  environment: CloudflareRuntimeEnv | undefined,
  aggregate: ReturnType<typeof summarizeGateSeries>,
  intent: AttendanceIntent
): Promise<string> {
  if (environment?.AI_ANALYSIS_ENABLED !== 'true') {
    throw new DependencyUnavailableError(
      'El análisis con IA está pendiente de activación. Los gráficos siguen disponibles.'
    );
  }
  const ai = environment.AI;
  if (!ai) {
    throw new DependencyUnavailableError('El análisis con IA no está disponible en este momento.');
  }
  const gatewayOptions = resolveAiGatewayOptions(environment.AI_GATEWAY_ID, intent);
  const payload = {
    messages: [
      {
        role: 'system' as const,
        content:
          'Responde brevemente en español usando solo los datos proporcionados. Los totales son registros por alumno y jornada, no alumnos únicos. No infieras faltas a partir de esperados menos ingresos: puede haber jornadas abiertas o exenciones. No infieras causas ni puntualidad de aula. Si faltan datos, dilo.',
      },
      { role: 'user' as const, content: buildAttendanceAiPrompt(aggregate, intent) },
    ],
    max_tokens: 250,
  };

  const gatewayMode = gatewayOptions ? 'gateway' : 'direct';
  const startedAt = Date.now();
  try {
    const output = gatewayOptions
      ? await ai.run(ATTENDANCE_AI_MODEL, payload, gatewayOptions)
      : await ai.run(ATTENDANCE_AI_MODEL, payload);
    const answer =
      typeof output === 'object' && output !== null && 'response' in output ? output.response : null;
    if (typeof answer !== 'string' || !answer.trim()) {
      throw new Error('empty response');
    }
    recordAiTelemetry(environment, intent, 'ok', gatewayMode, Date.now() - startedAt);
    return answer.trim().slice(0, 4000);
  } catch {
    recordAiTelemetry(environment, intent, 'error', gatewayMode, Date.now() - startedAt);
    throw new DependencyUnavailableError(
      'No se pudo generar el análisis. Es posible que la cuota de IA esté agotada; intenta más tarde.'
    );
  }
}
