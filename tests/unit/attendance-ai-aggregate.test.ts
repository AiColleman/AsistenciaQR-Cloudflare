import { describe, expect, it } from 'vitest';
import { aggregateGateSeries } from '../../src/server/supervision/attendance_ai_aggregate.js';

describe('attendance AI aggregates', () => {
  it('sums only verified counts and excludes personal details and unsupported punctuality', () => {
    const source = { from: '2026-03-02', to: '2026-03-03', days: [
      { day: '2026-03-02', expected: 100, entries: 85, late: 5, onTime: 80, studentName: 'Confidential' },
      { day: '2026-03-03', expected: 100, entries: 90, late: 4, onTime: 86 },
    ] };
    const result = aggregateGateSeries(source);
    expect(result).toEqual({ from: '2026-03-02', to: '2026-03-03', days: [
      { day: '2026-03-02', expected: 100, entries: 85, late: 5 },
      { day: '2026-03-03', expected: 100, entries: 90, late: 4 },
    ], totals: { expected: 200, entries: 175, late: 9 } });
    expect(JSON.stringify(result)).not.toContain('Confidential');
  });

  it('preserves an empty period without suggesting missing records are absences', () => {
    expect(aggregateGateSeries({ from: '2026-03-02', to: '2026-03-03', days: [] })).toEqual({
      from: '2026-03-02', to: '2026-03-03', days: [], totals: { expected: 0, entries: 0, late: 0 },
    });
  });

  it('rejects malformed or contradictory counts instead of sending invented numbers', () => {
    expect(() => aggregateGateSeries({ from: '2026-03-02', to: '2026-03-02', days: [
      { day: '2026-03-02', expected: 1, entries: 2, late: 0 },
    ] })).toThrow();
  });
});
