import type { summarizeGateSeries } from './attendance_ai_aggregate.js';

export type AttendanceIntent = 'summary' | 'trend' | 'late' | 'late_trend' | 'monthly_max' | 'levels' | 'day_summary' | 'week_summary' | 'week_trend' | 'daily_max';

export function buildAttendanceAiPrompt(aggregate: ReturnType<typeof summarizeGateSeries>, intent: AttendanceIntent): string {
  const shortTrend = (intent === 'trend' || intent === 'late_trend') && Date.parse(aggregate.to) - Date.parse(aggregate.from) <= 31 * 86400000;
  const prompts: Record<AttendanceIntent, string> = {
    summary: 'Resume los ingresos registrados en el período.',
    trend: shortTrend ? 'Describe los cambios de ingresos por día entre las jornadas con datos.' : 'Describe los cambios de ingresos por mes.',
    late: 'Resume las tardanzas registradas y su proporción sobre los ingresos.',
    late_trend: shortTrend ? 'Describe cómo cambiaron las tardanzas por día entre las jornadas con datos.' : 'Describe cómo cambiaron las tardanzas por mes.',
    monthly_max: 'Indica el mes con más ingresos registrados y la cifra. Si existe empate, menciónalo.',
    levels: 'Compara los ingresos registrados de primaria y secundaria. Si hay otro nivel, indícalo.',
    day_summary: 'Resume los ingresos registrados hoy.',
    week_summary: 'Resume los ingresos registrados esta semana.',
    week_trend: 'Describe cómo variaron los ingresos por día esta semana, usando solo las fechas con registros.',
    daily_max: 'Indica el día con más ingresos registrados y la cifra; si hay empate, menciónalo.',
  };
  const data = { from: aggregate.from, to: aggregate.to,
    days: shortTrend || intent === 'week_trend' || intent === 'week_summary' || intent === 'day_summary' ? aggregate.days : undefined,
    maxDayEntries: aggregate.maxDayEntries, daysWithMostEntries: intent === 'daily_max' ? aggregate.daysWithMostEntries : undefined,
    months: aggregate.months, levels: aggregate.levels, totals: aggregate.totals, lateRate: aggregate.lateRate,
    maxEntries: aggregate.maxEntries, monthsWithMostEntries: aggregate.monthsWithMostEntries };
  return `${prompts[intent]}\nDatos de Puerta: ${JSON.stringify(data)}`;
}
