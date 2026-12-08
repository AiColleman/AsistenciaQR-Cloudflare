import { describe, expect, it, vi } from 'vitest';
import { createSupervisionHandlers, type SupervisionDependencies } from '../../src/server/supervision/supervision_http.js';
import { DependencyUnavailableError, ForbiddenError } from '../../src/server/contracts/errors.js';

const schoolId = 'd91a3080-9d26-42a0-ad04-4369cecc0045';
const origin = 'http://localhost:3000';
const scope = { schoolId, actorId: schoolId, schoolDay: '2026-12-08', timezone: 'America/Lima', token: 'test', gateEnabled: true, classEnabled: true };
const series = { from: '2026-12-01', to: '2026-12-08', days: [{ day: '2026-12-01', expected: 10, entries: 8, late: 1, primaryEntries: 5, secondaryEntries: 3, otherLevelEntries: 0, onTime: 7, name: 'Private' }] };

function setup() {
  const authorize = vi.fn(async () => scope);
  const gateSeries = vi.fn(async () => series);
  const analyzeAttendance = vi.fn(async (_aggregate: unknown, _intent: string) => 'Hay ocho ingresos.');
  const handlers = createSupervisionHandlers({ authorize, gateSeries, analyzeAttendance } as unknown as SupervisionDependencies);
  const request = (body: unknown) => new Request(`${origin}/api/v1/supervision/attendance-ai?schoolId=${schoolId}`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { authorize, gateSeries, analyzeAttendance, handlers, request };
}
const input = { from: '2026-12-01', to: '2026-12-08', question: '¿Cómo va la asistencia?' };

describe('attendance AI HTTP boundary', () => {
  it('authorizes, queries trusted aggregates and never sends question or personal details to the model', async () => {
    const t = setup();
    const response = await t.handlers.attendanceAi(t.request(input));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(t.gateSeries).toHaveBeenCalledWith(scope, { from: input.from, to: input.to });
    expect(JSON.stringify(t.analyzeAttendance.mock.calls)).not.toMatch(/Cómo|Private|onTime/);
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
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Qué día hubo más ingresos?' }))).status).toBe(422);
    expect((await t.handlers.attendanceAi(t.request({ ...input, question: '¿Qué porcentaje de asistencia?' }))).status).toBe(422);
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
