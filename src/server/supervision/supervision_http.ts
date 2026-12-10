import { z, ZodError } from 'zod';
import { readJson, requireJsonOrigin } from '../auth/auth_http.js';
import { resolveCorrelationId } from '../contracts/correlation.js';
import { DecisionInputSchema, type DecisionInput } from '../contracts/dtos/correction.js';
import { ReportContextFilterSchema, ReportExportFormatSchema } from '../contracts/dtos/report.js';
import { REPORT_XLSX_MIME, REPORT_ZIP_MIME, type ReportChannel } from '../contracts/dtos/school_reports.js';
import { AppError, ForbiddenError, ValidationError, formatErrorResponse } from '../contracts/errors.js';
import { summarizeGateSeries } from './attendance_ai_aggregate.js';
import type { AttendanceIntent } from './attendance_ai_prompt.js';

const identifier = z.string().uuid();
const day = z.string().date();
const schoolQuery = z.object({ schoolId: identifier }).strict();
const dashboardQuery = schoolQuery.extend({
  channel: z.enum(['GATE', 'CLASS']),
  schoolDay: day.optional(),
  levelId: identifier.optional(),
  sectionId: identifier.optional(),
  detail: z.enum(['pending', 'incident']).optional(),
  view: z.literal('day').optional(),
});
const DecisionSchema = DecisionInputSchema.extend({ reason: z.string().trim().min(10).max(1000) });
const exportDates = {
  from: day,
  to: day,
  context: ReportContextFilterSchema,
};
const reportInput = z.object({
  ...exportDates,
  format: ReportExportFormatSchema.or(z.literal('ZIP')),
  levelId: identifier.optional(),
  shiftId: identifier.optional(),
  gradeId: identifier.optional(),
  sectionId: identifier.optional(),
  studentId: identifier.optional(),
  periodPreset: z.enum(['DAY', 'WEEK', 'MONTH', 'YEAR']).optional(),
  includeNominal: z.boolean().optional(),
}).strict().superRefine((input, ctx) => {
  if (input.format === 'ZIP' && (!input.sectionId || input.studentId)) {
    ctx.addIssue({ code: 'custom', message: 'Selecciona una sección para exportar fichas individuales.' });
  }
  if (input.includeNominal && (input.format !== 'PDF' || input.studentId || input.sectionId || input.gradeId)) {
    ctx.addIssue({ code: 'custom', message: 'El anexo nominal está disponible en los PDF de colegio y turno.' });
  }
});
const exportOptionsQuery = schoolQuery.extend(exportDates);
const gateSeriesQuery = schoolQuery.extend({
  from: day,
  to: day,
});
const attendanceAiInput = z.object({ from: day, to: day, question: z.string().trim().min(1).max(240), detail: z.object({studentId:identifier,yearId:identifier,kind:z.enum(['late','missing'])}).strict().optional() }).strict();
const allowedQuestionWords = new Set('que como cual cuales es son fue fueron va van esta este estan la el las los de del en por para y un una unos unas al a me dame muestra mostrar explica explicar describe describir resume resumen analisis analiza comparar compara comparacion diferencia diferencias evolucion evoluciono variaron vario tendencia tendencias asistencia asistencias ingreso ingresos entrada entradas llegada llegadas tardanza tardanzas tarde tardes dia dias fecha fechas periodo semanas semana mes meses hoy anterior anteriores respecto hubo hay tuvo mayor menor mas menos cuanto cuantos cantidad numero total promedio porcentaje porcentajes registrado registrados registradas registrada grafico grafica primaria secundaria nivel niveles'.split(' '));
function classifyQuestion(question: string, from: string, to: string, schoolDay: string): AttendanceIntent {
  const words: string[] = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]+|\d+/g) ?? [];
  if (!words.length || words.some(word => !allowedQuestionWords.has(word))) throw new ValidationError('Pregunta por el resumen, la tendencia o las tardanzas de Puerta, sin nombres ni DNI.');
  const isLate = words.some(word => ['tardanza', 'tardanzas', 'tarde', 'tardes'].includes(word));
  const isLevel = words.some(word => ['primaria', 'secundaria', 'niveles', 'nivel'].includes(word));
  const isRate = words.some(word => ['porcentaje', 'porcentajes', 'promedio'].includes(word));
  if (words.some(word => ['anterior', 'anteriores'].includes(word)) || (isRate && !isLate)) throw new ValidationError('Esta comparación todavía no está disponible.');
  if (words.includes('este') && words.includes('mes') && (from !== `${schoolDay.slice(0, 7)}-01` || to !== schoolDay)) throw new ValidationError('Para consultar este mes, selecciona el filtro mensual.');
  if (words.includes('hoy')) {
    if (from !== schoolDay || to !== schoolDay || isLate || isLevel || words.includes('mas') || words.includes('mayor')) throw new ValidationError('Para consultar hoy, selecciona el filtro diario de hoy.');
    return 'day_summary';
  }
  if (words.includes('semana') || words.includes('semanas')) {
    const date = new Date(`${schoolDay}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const monday = date.toISOString().slice(0, 10);
    if (from !== monday || to !== schoolDay || isLate || isLevel || words.includes('mas') || words.includes('mayor')) throw new ValidationError('Para consultar esta semana, selecciona el filtro semanal.');
    return words.some(word => ['tendencia', 'tendencias', 'variaron', 'vario', 'evolucion', 'evoluciono'].includes(word)) ? 'week_trend' : 'week_summary';
  }
  if (words.includes('dia') || words.includes('dias')) {
    if ((words.includes('mas') || words.includes('mayor')) && !isLate && !isLevel) return 'daily_max';
    throw new ValidationError('Prueba preguntar qué día tuvo más ingresos o selecciona el filtro diario.');
  }
  if ((isLevel && (isLate || isRate || words.includes('mes'))) || (isLate && (words.includes('mas') || words.includes('mayor')))) throw new ValidationError('Esta comparación todavía no está disponible. Prueba con una de las preguntas sugeridas.');
  if (words.includes('primaria') || words.includes('secundaria') || words.includes('niveles') || words.includes('nivel')) return 'levels';
  if ((words.includes('mes') || words.includes('meses')) && (words.includes('mas') || words.includes('mayor'))) return 'monthly_max';
  if (words.some(word => ['menor', 'menos', 'promedio'].includes(word))) throw new ValidationError('Por ahora pregunta por el resumen, el mes con más ingresos, la tendencia, tardanzas o comparación por niveles.');
  if (isLate) return words.some(word => ['tendencia', 'tendencias', 'evolucion', 'evoluciono', 'variaron', 'vario'].includes(word)) ? 'late_trend' : 'late';
  if (words.some(word => ['cuanto', 'cuantos'].includes(word))) throw new ValidationError('Por ahora pregunta por el resumen, el mes con más ingresos, la tendencia, tardanzas o comparación por niveles.');
  if (words.some(word => ['tendencia', 'tendencias', 'evolucion', 'evoluciono', 'variaron', 'vario', 'comparar', 'compara', 'comparacion', 'diferencia', 'diferencias'].includes(word))) return 'trend';
  return 'summary';
}
const reportDataQuery = schoolQuery.extend({
  channel: z.enum(['GATE', 'CLASS']),
  period: z.string().regex(/^[1-9]\d{3}(?:-(0[1-9]|1[0-2]))?$/).optional(),
  schoolDay: day.optional(),
  sectionId: identifier.optional(),
});

export interface SupervisionAccess {
  actorId: string;
  schoolId: string;
  schoolDay: string;
  timezone: string;
  token: string;
  gateEnabled: boolean;
  classEnabled: boolean;
}

export interface BoardInput {
  channel: 'GATE' | 'CLASS';
  schoolDay: string;
  levelId?: string;
  sectionId?: string;
}

export type ReportInput = z.infer<typeof reportInput>;

export interface ReportCalendarInput {
  channel: ReportChannel;
  period?: string;
}

export interface ReportDayInput {
  channel: ReportChannel;
  schoolDay: string;
  sectionId?: string;
}

export interface SupervisionDependencies {
  authorize(request: Request, schoolId: string): Promise<SupervisionAccess>;
  board(scope: SupervisionAccess, input: BoardInput): Promise<unknown>;
  gateOverview(scope: SupervisionAccess, schoolDay: string): Promise<unknown>;
  pending(scope: SupervisionAccess, schoolDay: string, sectionId: string): Promise<unknown>;
  incident(scope: SupervisionAccess, schoolDay: string, sectionId: string): Promise<unknown>;
  decide(scope: SupervisionAccess, id: string, input: DecisionInput, key: string): Promise<unknown>;
  exportOptions(scope: SupervisionAccess, input: Pick<ReportInput, 'from' | 'to'>): Promise<unknown>;
  previewReport(scope: SupervisionAccess, input: ReportInput): Promise<unknown>;
  exportReport(scope: SupervisionAccess, input: ReportInput, key: string): Promise<unknown>;
  download(scope: SupervisionAccess, id: string): Promise<{ fileName: string; mimeType: string; fileContent: string }>;
  gateSeries?(scope: SupervisionAccess, input: { from: string; to: string }): Promise<unknown>;
  studentRanking?(scope: SupervisionAccess, input: {from:string; to:string; kind:'late'|'missing'}): Promise<Array<{name:string; count:number; year?:string; studentId?:string; yearId?:string}>>;
  studentDetail?(scope: SupervisionAccess, input: {from:string; to:string; studentId:string; yearId:string; kind:'late'|'missing'}): Promise<Array<{day:string; section:string}>>;
  analyzeAttendance?(aggregate: ReturnType<typeof summarizeGateSeries>, intent: AttendanceIntent): Promise<string>;
  reportCalendar(scope: SupervisionAccess, input: ReportCalendarInput): Promise<unknown>;
  reportDay(scope: SupervisionAccess, input: ReportDayInput): Promise<unknown>;
}

function query(request: Request) {
  const values = new URL(request.url).searchParams;
  if (new Set(values.keys()).size !== [...values.keys()].length) throw new ValidationError();
  return Object.fromEntries(values);
}

function idempotencyKey(request: Request): string {
  const key = identifier.safeParse(request.headers.get('idempotency-key')?.trim());
  if (!key.success) throw new ValidationError('Falta una clave de idempotencia UUID válida.');
  return key.data;
}

export function assertEnabled(scope: Pick<SupervisionAccess, 'gateEnabled' | 'classEnabled'>, channel: BoardInput['channel'] | 'BOTH') {
  const enabled = channel === 'BOTH' ? scope.gateEnabled && scope.classEnabled
    : channel === 'GATE' ? scope.gateEnabled : scope.classEnabled;
  if (!enabled) throw new ForbiddenError('Este control de asistencia está desactivado.');
}

export function assertExportPeriod(scope: Pick<SupervisionAccess, 'gateEnabled' | 'classEnabled' | 'schoolDay'>, { context, from, to }: Pick<ReportInput, 'context' | 'from' | 'to'>) {
  assertEnabled(scope, context === 'CLASSROOM' ? 'CLASS' : context);
  if (from > to || to > scope.schoolDay || Date.parse(to) - Date.parse(from) > 366 * 86400000) {
    throw new ValidationError('Selecciona un rango válido de hasta un año escolar.');
  }
}

export function createSupervisionHandlers(deps: SupervisionDependencies) {
  async function respond(request: Request, work: (headers: Headers) => Promise<Response>) {
    const correlationId = resolveCorrelationId(request.headers.get('x-correlation-id') ?? undefined);
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'x-correlation-id': correlationId,
    });
    try {
      return await work(headers);
    } catch (error) {
      const failure = error instanceof ZodError ? new ValidationError(error.issues[0]?.message) : error;
      return Response.json(formatErrorResponse(failure, correlationId), {
        status: failure instanceof AppError ? failure.statusCode : 500,
        headers,
      });
    }
  }

  function authorizeSchool(request: Request) {
    return deps.authorize(request, schoolQuery.parse(query(request)).schoolId);
  }

  return {
    dashboard: (request: Request) => respond(request, async (headers) => {
      const { schoolId, detail, schoolDay, channel, view, ...filters } = dashboardQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertEnabled(scope, channel);
      const date = schoolDay ?? scope.schoolDay;
      if (view === 'day') {
        if (channel !== 'GATE' || detail || filters.levelId || filters.sectionId) {
          throw new ValidationError('El resumen de la jornada de Puerta abarca todos los turnos.');
        }
        return Response.json(await deps.gateOverview(scope, date), { headers });
      }
      if (detail) {
        if (channel !== 'GATE' || !filters.sectionId) throw new ValidationError('Selecciona una sección de Puerta.');
        const result = detail === 'pending'
          ? await deps.pending(scope, date, filters.sectionId)
          : await deps.incident(scope, date, filters.sectionId);
        return Response.json(result, { headers });
      }
      return Response.json(await deps.board(scope, { channel, schoolDay: date, ...filters }), { headers });
    }),
    reportData: (request: Request) => respond(request, async (headers) => {
      const { schoolId, channel, period, schoolDay, sectionId } = reportDataQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertEnabled(scope, channel);
      if (schoolDay) {
        if (period || schoolDay > scope.schoolDay) throw new ValidationError('Selecciona una fecha escolar hasta hoy.');
        if (channel === 'CLASS' && !sectionId) throw new ValidationError('Selecciona una sección de Aula.');
        return Response.json(await deps.reportDay(scope, { channel, schoolDay, ...(sectionId ? { sectionId } : {}) }), { headers });
      }
      if (sectionId || (period && period > scope.schoolDay.slice(0, period.length))) {
        throw new ValidationError('Selecciona un período hasta hoy.');
      }
      return Response.json(await deps.reportCalendar(scope, { channel, ...(period ? { period } : {}) }), { headers });
    }),
    decide: (request: Request, id: string) => respond(request, async (headers) => {
      requireJsonOrigin(request);
      const scope = await authorizeSchool(request);
      const input = DecisionSchema.parse(await readJson(request));
      const result = await deps.decide(scope, identifier.parse(id), input, idempotencyKey(request));
      return Response.json(result, { headers });
    }),
    exportOptions: (request: Request) => respond(request, async (headers) => {
      const { schoolId, ...input } = exportOptionsQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertExportPeriod(scope, input);
      return Response.json(await deps.exportOptions(scope, { from: input.from, to: input.to }), { headers });
    }),
    previewReport: (request: Request) => respond(request, async (headers) => {
      requireJsonOrigin(request);
      const scope = await authorizeSchool(request);
      const input = reportInput.parse(await readJson(request));
      assertExportPeriod(scope, input);
      return Response.json(await deps.previewReport(scope, input), { headers });
    }),
    exportReport: (request: Request) => respond(request, async (headers) => {
      requireJsonOrigin(request);
      const scope = await authorizeSchool(request);
      const input = reportInput.parse(await readJson(request));
      assertExportPeriod(scope, input);
      return Response.json(await deps.exportReport(scope, input, idempotencyKey(request)), { headers, status: 201 });
    }),
    file: (request: Request, id: string) => respond(request, async (headers) => {
      const scope = await authorizeSchool(request);
      const file = await deps.download(scope, identifier.parse(id));
      if (!/^[\w.-]+$/.test(file.fileName) ||
          !['application/pdf', 'text/csv; charset=utf-8', REPORT_XLSX_MIME, REPORT_ZIP_MIME].includes(file.mimeType)) {
        throw new ValidationError('No se pudo preparar la descarga.');
      }
      headers.set('Content-Type', file.mimeType);
      headers.set('Content-Disposition', `attachment; filename="${file.fileName}"`);
      const encoding = file.mimeType === 'application/pdf' ? 'latin1'
        : file.mimeType === REPORT_XLSX_MIME || file.mimeType === REPORT_ZIP_MIME ? 'base64' : null;
      const body = encoding ? new Uint8Array(Buffer.from(file.fileContent, encoding)) : file.fileContent;
      return new Response(body, { headers });
    }),
    gateSeries: (request: Request) => respond(request, async (headers) => {
      const { schoolId, from, to } = gateSeriesQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertEnabled(scope, 'GATE');
      if (from > to || to > scope.schoolDay || Date.parse(to) - Date.parse(from) > 95 * 86400000) {
        throw new ValidationError('Selecciona un rango válido de hasta 95 días hasta hoy.');
      }
      if (!deps.gateSeries) throw new ValidationError('Serie diaria de puerta no disponible.');
      return Response.json(await deps.gateSeries(scope, { from, to }), { headers });
    }),
    attendanceAi: (request: Request) => respond(request, async (headers) => {
      requireJsonOrigin(request);
      const { schoolId } = schoolQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertEnabled(scope, 'GATE');
      const { from, to, question, detail } = attendanceAiInput.parse(await readJson(request));
      if (from > to || to > scope.schoolDay || Date.parse(to) - Date.parse(from) > 366 * 86400000) throw new ValidationError('Selecciona un rango válido de hasta un año hasta hoy.');
      if (detail) {
        if (!deps.studentDetail) throw new ValidationError('Detalle no disponible.');
        return Response.json({detail:await deps.studentDetail(scope,{...detail,from,to})},{headers});
      }
      const normalizedQuestion = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
      if (['comparar con periodo anterior','comparar con semana pasada','comparar con mes pasado'].includes(normalizedQuestion)) {
        if (!deps.gateSeries) throw new ValidationError('Comparación no disponible.');
        const previousEnd = new Date(Date.parse(`${from}T00:00:00Z`) - 86400000);
        let previousStart = new Date(previousEnd.getTime() - (Date.parse(to) - Date.parse(from)));
        if (normalizedQuestion === 'comparar con semana pasada') {
          const monday = new Date(`${scope.schoolDay}T00:00:00Z`);
          monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
          if (from !== monday.toISOString().slice(0,10) || to !== scope.schoolDay) throw new ValidationError('Selecciona Esta semana para comparar con la semana pasada.');
          previousStart = new Date(previousEnd.getTime() - 6*86400000);
        }
        if (normalizedQuestion === 'comparar con mes pasado') {
          if (from !== `${scope.schoolDay.slice(0,7)}-01` || to !== scope.schoolDay) throw new ValidationError('Selecciona Este mes para comparar con el mes pasado.');
          previousStart = new Date(Date.UTC(previousEnd.getUTCFullYear(),previousEnd.getUTCMonth(),1));
        }
        const prior = {from:previousStart.toISOString().slice(0,10),to:previousEnd.toISOString().slice(0,10)};
        const [currentSeries,previousSeries] = await Promise.all([
          deps.gateSeries(scope, {from,to}), deps.gateSeries(scope, prior),
        ]);
        const current=summarizeGateSeries(currentSeries as Parameters<typeof summarizeGateSeries>[0]);
        const previous=summarizeGateSeries(previousSeries as Parameters<typeof summarizeGateSeries>[0]);
        return Response.json({ answer: normalizedQuestion === 'comparar con periodo anterior' ? 'Comparación de registros de Puerta en períodos de igual duración.' : 'Comparación de registros de Puerta; revisa las fechas y jornadas de cada período.',
          comparison:{current:{from,to,...current.totals,days:current.days.length},previous:{...prior,...previous.totals,days:previous.days.length}} }, {headers});
      }
      const rankingQuestion = normalizedQuestion.replace(/ (este mes|esta semana|hoy)$/, '');
      const lateRanking = /^(que|cual|quien|cuales|mostrar|muestra|consultar) (estudiante|estudiantes|alumno|alumnos) (tiene|tienen|con) mas (tardanzas|tardanza)$/.test(rankingQuestion) || /^(cual es el|quien es el) (estudiante|alumno) mas (tardon|tardona)$/.test(rankingQuestion);
      const missingRanking = /^(que|cual|quien|cuales|mostrar|muestra|consultar) (estudiante|estudiantes|alumno|alumnos) (tiene|tienen|con) mas (faltas|inasistencias)$/.test(rankingQuestion) || /^(cual es el|quien es el) (estudiante|alumno) mas (falton|faltona)$/.test(rankingQuestion);
      if (lateRanking || missingRanking) {
        if (normalizedQuestion.endsWith(' hoy') && (from !== scope.schoolDay || to !== scope.schoolDay)) throw new ValidationError('Para consultar hoy, selecciona el filtro diario de hoy.');
        if (normalizedQuestion.endsWith(' este mes') && (from !== `${scope.schoolDay.slice(0,7)}-01` || to !== scope.schoolDay)) throw new ValidationError('Para consultar este mes, selecciona el filtro mensual.');
        if (normalizedQuestion.endsWith(' esta semana')) {
          const monday = new Date(`${scope.schoolDay}T00:00:00Z`);
          monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
          if (from !== monday.toISOString().slice(0,10) || to !== scope.schoolDay) throw new ValidationError('Para consultar esta semana, selecciona el filtro semanal.');
        }
        if (!deps.studentRanking) throw new ValidationError('Consulta por estudiante no disponible.');
        const kind = lateRanking ? 'late' : 'missing';
        const ranking = await deps.studentRanking(scope, { from, to, kind });
        const answer = kind === 'late'
          ? 'Estudiantes con más tardanzas registradas en Puerta.'
          : 'Estudiantes con más jornadas cerradas sin ingreso en Puerta; esto no determina faltas en aula.';
        return Response.json({ answer, ranking, rankingKind:kind }, { headers });
      }
      const intent = classifyQuestion(question, from, to, scope.schoolDay);
      if (!deps.gateSeries || !deps.analyzeAttendance) throw new ValidationError('Análisis no disponible.');
      const series = await deps.gateSeries(scope, { from, to }) as Parameters<typeof summarizeGateSeries>[0];
      const aggregate = summarizeGateSeries(series);
      if (!aggregate.days.length) return Response.json({ answer: 'No hay jornadas de Puerta registradas en este período.', aggregate }, { headers });
      const answer = await deps.analyzeAttendance(aggregate, intent);
      return Response.json({ answer, aggregate }, { headers });
    }),
    attendanceAiStats: (request: Request) => respond(request, async (headers) => {
      const { schoolId, from, to } = gateSeriesQuery.parse(query(request));
      const scope = await deps.authorize(request, schoolId);
      assertEnabled(scope, 'GATE');
      if (from > to || to > scope.schoolDay || Date.parse(to) - Date.parse(from) > 366 * 86400000) throw new ValidationError('Selecciona un rango válido de hasta un año hasta hoy.');
      if (!deps.gateSeries) throw new ValidationError('Estadísticas no disponibles.');
      const series = await deps.gateSeries(scope, { from, to }) as Parameters<typeof summarizeGateSeries>[0];
      return Response.json({ aggregate: summarizeGateSeries(series) }, { headers });
    }),
  };
}
