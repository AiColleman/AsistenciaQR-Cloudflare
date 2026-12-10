import { describe, expect, it } from 'vitest';
import { buildAttendanceAiPrompt } from '../../src/server/supervision/attendance_ai_prompt.js';
import { summarizeGateSeries } from '../../src/server/supervision/attendance_ai_aggregate.js';

describe('attendance AI prompt', () => {
  it('provides verified tardiness counts by level for follow-up questions', () => {
    const aggregate=summarizeGateSeries({from:'2026-12-07',to:'2026-12-07',days:[{day:'2026-12-07',expected:8,entries:7,late:2,primaryEntries:4,secondaryEntries:3,otherLevelEntries:0,primaryLate:1,secondaryLate:1,otherLevelLate:0}]});
    expect(aggregate.lateByLevel).toEqual({primary:1,secondary:1,other:0});
  });
  it('uses daily values for short attendance and late trends without passing names', () => {
    const source = { from: '2026-12-07', to: '2026-12-08', days: [
      { day: '2026-12-07', expected: 8, entries: 7, late: 2, primaryEntries: 4, secondaryEntries: 3, otherLevelEntries: 0, name: 'private' },
      { day: '2026-12-08', expected: 8, entries: 8, late: 1, primaryEntries: 5, secondaryEntries: 3, otherLevelEntries: 0 },
    ] };
    const aggregate = summarizeGateSeries(source);
    for (const intent of ['trend', 'late_trend'] as const) {
      const prompt = buildAttendanceAiPrompt(aggregate, intent);
      expect(prompt).toContain('por día');
      expect(prompt).toContain('2026-12-07');
      expect(prompt).toContain('2026-12-08');
      expect(prompt).not.toContain('private');
    }
  });
  it('uses monthly summaries for longer trends', () => {
    const prompt = buildAttendanceAiPrompt(summarizeGateSeries({ from: '2026-03-01', to: '2026-12-08', days: [] }), 'trend');
    expect(prompt).toContain('por mes');
    expect(prompt).not.toContain('"days"');
  });
});
