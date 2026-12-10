import { describe, expect, it, vi } from 'vitest';
import { createSupervisionHandlers, type SupervisionDependencies } from '../../src/server/supervision/supervision_http.js';
import { DependencyUnavailableError, ForbiddenError } from '../../src/server/contracts/errors.js';

const schoolId = 'd91a3080-9d26-42a0-ad04-4369cecc0045';
const origin = 'http://localhost:3000';
const scope = { schoolId, actorId: schoolId, schoolDay: '2026-12-08', timezone: 'America/Lima', token: 'test', gateEnabled: true, classEnabled: true };
const series = { from: '2026-12-01', to: '2026-12-08', days: [{ day: '2026-12-01', expected: 10, entries: 8, late: 1, primaryEntries: 5, secondaryEntries: 3, otherLevelEntries: 0, onTime: 7, name: 'Private' }] };

function setup() {
  const authorize = vi.fn(async () => scope);
  const gateSeries = vi.fn(async (_scope: typeof scope, _range: { from:string; to:string }) => series);
  const analyzeAttendance = vi.fn(async (_aggregate: unknown, _intent: string) => 'Hay ocho ingresos.');
  const studentRanking = vi.fn(async () => [{ name: 'Estudiante sintético', count: 3 }]);
  const studentDetail = vi.fn(async () => [{day:'2026-12-01', section:'1 A'}]);
  const handlers = createSupervisionHandlers({ authorize, gateSeries, analyzeAttendance, studentRanking, studentDetail } as unknown as SupervisionDependencies);
  const request = (body: unknown) => new Request(`${origin}/api/v1/supervision/attendance-ai?schoolId=${schoolId}`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { authorize, gateSeries, analyzeAttendance, studentRanking, studentDetail, handlers, request };
}
const input = { from: '2026-12-01', to: '2026-12-08', question: '¿Cómo va la asistencia?' };

describe('attendance AI HTTP boundary', () => {
  it('returns scoped records explaining a ranking without sending personal data to AI', async () => {
    const t=setup();
    const detail={studentId:schoolId,yearId:schoolId,kind:'late'};
    const response=await t.handlers.attendanceAi(t.request({...input,question:'Detalle',detail}));
    expect(response.status).toBe(200);
    expect((await response.json()).detail).toEqual([{day:'2026-12-01',section:'1 A'}]);
    expect(t.studentDetail).toHaveBeenCalledWith(scope,{...detail,from:input.from,to:input.to});
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
    t.authorize.mockRejectedValueOnce(new ForbiddenError());
    expect((await t.handlers.attendanceAi(t.request({...input,question:'Detalle',detail}))).status).toBe(403);
    expect(t.studentDetail).toHaveBeenCalledTimes(1);
    expect((await t.handlers.attendanceAi(t.request({...input,question:'Detalle',detail:{...detail,studentId:'invalid'}}))).status).toBe(422);
  });
  it('authorizes, queries trusted aggregates and never sends question or personal details to the model', async () => {
    const t = setup();
    const response = await t.handlers.attendanceAi(t.request(input));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(t.gateSeries).toHaveBeenCalledWith(scope, { from: input.from, to: input.to });
    expect(JSON.stringify(t.analyzeAttendance.mock.calls)).not.toMatch(/Cómo|Private|onTime/);
  });
  it('returns an authorized tardiness ranking without sharing student names with the model', async () => {
    const t=setup();
    const response=await t.handlers.attendanceAi(t.request({...input,question:'¿Qué estudiante tiene más tardanzas?'}));
    expect(response.status).toBe(200);
    expect((await response.json()).ranking).toEqual([{name:'Estudiante sintético',count:3}]);
    expect(t.studentRanking).toHaveBeenCalledWith(scope,{from:input.from,to:input.to,kind:'late'});
    expect((await t.handlers.attendanceAi(t.request({...input,question:'¿Qué estudiante tiene más tardanzas hoy?'}))).status).toBe(422);
    expect(t.studentRanking).toHaveBeenCalledTimes(1);
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
    t.authorize.mockRejectedValueOnce(new ForbiddenError());
    expect((await t.handlers.attendanceAi(t.request({...input,question:'¿Qué estudiante tiene más faltas?'}))).status).toBe(403);
    expect(t.studentRanking).toHaveBeenCalledTimes(1);
  });
  it('compares trusted aggregates with the immediately previous equal period without personal data', async () => {
    const t=setup();
    const response=await t.handlers.attendanceAi(t.request({...input,question:'Comparar con periodo anterior'}));
    expect(response.status).toBe(200);
    expect(t.gateSeries).toHaveBeenCalledTimes(2);
    expect(t.gateSeries.mock.calls[1][1]).toEqual({from:'2026-11-23',to:'2026-11-30'});
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
    const result=await response.json();
    expect(result.comparison.current.entries).toBe(8);
    expect(result.comparison.previous.entries).toBe(8);
    const calendar=await t.handlers.attendanceAi(t.request({...input,from:'2026-12-07',question:'Comparar con semana pasada'}));
    expect(calendar.status).toBe(200);
    expect(t.gateSeries.mock.calls.at(-1)?.[1]).toEqual({from:'2026-11-30',to:'2026-12-06'});
    expect((await t.handlers.attendanceAi(t.request({...input,question:'Comparar con semana pasada'}))).status).toBe(422);
  });
  it('rejects unsupported personal questions without invoking the model', async () => {
    const t = setup();
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Cómo está Camila 90000001?' }))).status).toBe(422);
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
  });
  it('refuses unauthorized, disabled, and invalid ranges before querying or calling AI', async () => {
    const t = setup();
    t.authorize.mockResolvedValueOnce({ ...scope, gateEnabled: false });
    expect((await t.handlers.attendanceAi(t.request(input))).status).toBe(403);
    expect((await t.handlers.attendanceAi(t.request({ ...input, to: '2026-12-09' }))).status).toBe(422);
    expect(t.gateSeries).not.toHaveBeenCalled();
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
  });
  it('does not invoke the model for an empty period', async () => {
    const t = setup(); t.gateSeries.mockResolvedValueOnce({ ...series, days: [] });
    const response = await t.handlers.attendanceAi(t.request(input));
    expect(response.status).toBe(200);
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
  });
  it('supports annual periods, level comparisons and month-specific questions', async () => {
    const t = setup();
    expect((await t.handlers.attendanceAi(t.request({ ...input, from: '2026-03-02', question: 'Compará primaria y secundaria' }))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls[0][1]).toBe('levels');
    expect((await t.handlers.attendanceAi(t.request({ ...input, from: '2026-03-02', question: '¿Qué mes tuvo más ingresos?' }))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls[1][1]).toBe('monthly_max');
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: 'Tendencia de tardanzas' }))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls[2][1]).toBe('late_trend');
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Qué mes tuvo más tardanzas?' }))).status).toBe(422);
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: 'Porcentaje de primaria' }))).status).toBe(422);
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Qué día hubo más ingresos?' }))).status).toBe(200);
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Qué porcentaje de asistencia?' }))).status).toBe(422);
  });
  it('supports today and this week only when the selected dates match the school calendar', async () => {
    const t = setup();
    const today = { from: '2026-12-08', to: '2026-12-08', question: '¿Cómo van los ingresos hoy?' };
    t.gateSeries.mockResolvedValueOnce({ ...series, from: today.from, to: today.to, days: [{ ...series.days[0], day: today.from }] });
    expect((await t.handlers.attendanceAi(t.request(today))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls[0][1]).toBe('day_summary');
    expect((t.analyzeAttendance.mock.calls[0][0] as { days: Array<{ day: string }> }).days[0].day).toBe('2026-12-08');
    const week = { from: '2026-12-07', to: '2026-12-08', question: '¿Cómo variaron los ingresos esta semana?' };
    t.gateSeries.mockResolvedValueOnce({ ...series, from: week.from, to: week.to, days: [{ ...series.days[0], day: week.from }, { ...series.days[0], day: week.to }] });
    expect((await t.handlers.attendanceAi(t.request(week))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls[1][1]).toBe('week_trend');
    expect((t.analyzeAttendance.mock.calls[1][0] as { days: Array<{ day: string }> }).days.map(d => d.day)).toEqual(['2026-12-07', '2026-12-08']);
    expect((await t.handlers.attendanceAi(t.request({ ...week, from: '2026-12-01' }))).status).toBe(422);
    expect((await t.handlers.attendanceAi(t.request({ ...today, from: '2026-12-07' }))).status).toBe(422);
    const month = { from: '2026-12-01', to: '2026-12-08', question: '¿Cómo va la asistencia este mes?' };
    expect((await t.handlers.attendanceAi(t.request(month))).status).toBe(200);
    expect((await t.handlers.attendanceAi(t.request({ ...month, question: '¿Cómo variaron los ingresos este mes?' }))).status).toBe(200);
    expect(t.analyzeAttendance.mock.calls.at(-1)?.[1]).toBe('trend');
    expect((await t.handlers.attendanceAi(t.request({ ...month, from: '2026-11-01' }))).status).toBe(422);
    expect((await t.handlers.attendanceAi(t.request({ ...month, from: '2026-03-01', question: '¿Qué día tuvo más ingresos este mes?' }))).status).toBe(422);
    t.authorize.mockResolvedValueOnce({ ...scope, schoolDay: '2026-01-01' });
    expect((await t.handlers.attendanceAi(t.request({ ...week, from: '2025-12-29', to: '2026-01-01' }))).status).toBe(200);
  });
  it('serves monthly statistics without invoking AI', async () => {
    const t = setup();
    const url = `${origin}/api/v1/supervision/attendance-ai?schoolId=${schoolId}&from=2026-03-02&to=2026-12-08`;
    const response = await t.handlers.attendanceAiStats(new Request(url));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.aggregate.months[0].entries).toBe(8);
    expect(body.aggregate.levels).toEqual({ primary: 5, secondary: 3, other: 0 });
    expect(body.aggregate.lateRate).toBe(12.5);
    expect(t.analyzeAttendance).not.toHaveBeenCalled();
  });
  it('rejects cross-origin and failed authorization, and returns a safe model failure', async () => {
    const t = setup();
    const cross = new Request(`${origin}/api/v1/supervision/attendance-ai?schoolId=${schoolId}`, { method: 'POST', headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    expect((await t.handlers.attendanceAi(cross)).status).toBe(403);
    t.authorize.mockRejectedValueOnce(new ForbiddenError());
    expect((await t.handlers.attendanceAi(t.request(input))).status).toBe(403);
    expect(t.gateSeries).not.toHaveBeenCalled();
    t.analyzeAttendance.mockRejectedValueOnce(new DependencyUnavailableError('Servicio no disponible.'));
    expect((await t.handlers.attendanceAi(t.request(input))).status).toBe(503);
  });
});
