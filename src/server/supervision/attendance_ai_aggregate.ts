import { ValidationError } from '../contracts/errors.js';

type DayCounts = { day: string; expected: number; entries: number; late: number; primaryEntries?: number; secondaryEntries?: number; otherLevelEntries?: number; primaryLate?:number; secondaryLate?:number; otherLevelLate?:number };
type GateSeries = { from: string; to: string; days: DayCounts[] };

// The source also has identity and punctuality-related fields. Explicitly project
// only independently verified aggregate counts before building any AI prompt.
export function aggregateGateSeries(series: GateSeries) {
  const totals = { expected: 0, entries: 0, late: 0 };
  const days = series.days.map(({ day, expected, entries, late }) => {
    if (![expected, entries, late].every(value => Number.isSafeInteger(value) && value >= 0)
        || entries > expected || late > entries) {
      throw new ValidationError('No se pudo calcular un resumen de asistencia consistente.');
    }
    totals.expected += expected;
    totals.entries += entries;
    totals.late += late;
    if (![totals.expected, totals.entries, totals.late].every(Number.isSafeInteger)) {
      throw new ValidationError('No se pudo calcular un resumen de asistencia consistente.');
    }
    return { day, expected, entries, late };
  });
  return { from: series.from, to: series.to, days, totals };
}

export function summarizeGateSeries(series: GateSeries) {
  const base = aggregateGateSeries(series);
  const byMonth = new Map<string, { month: string; expected: number; entries: number; late: number }>();
  const levels = { primary: 0, secondary: 0, other: 0 };
  let lateByLevel: {primary:number;secondary:number;other:number}|null = {primary:0,secondary:0,other:0};
  for (const row of series.days) {
    const values = [row.primaryEntries, row.secondaryEntries, row.otherLevelEntries];
    if (!values.every(value => Number.isSafeInteger(value) && value! >= 0) || values.reduce<number>((a, b) => a + b!, 0) !== row.entries) throw new ValidationError('No se pudo calcular el resumen por nivel.');
    levels.primary += row.primaryEntries!; levels.secondary += row.secondaryEntries!; levels.other += row.otherLevelEntries!;
    const lateValues=[row.primaryLate,row.secondaryLate,row.otherLevelLate];
    if (lateValues.every(value=>value===undefined)) lateByLevel=null;
    else if (!lateValues.every((value,index)=>Number.isSafeInteger(value) && value!>=0 && value!<=values[index]!) || lateValues.reduce<number>((a,b)=>a+b!,0)!==row.late) throw new ValidationError('No se pudo calcular el resumen de tardanzas por nivel.');
    else if (lateByLevel) { lateByLevel.primary+=row.primaryLate!; lateByLevel.secondary+=row.secondaryLate!; lateByLevel.other+=row.otherLevelLate!; }
    const key = row.day.slice(0, 7);
    const item = byMonth.get(key) ?? { month: key, expected: 0, entries: 0, late: 0 };
    item.expected += row.expected; item.entries += row.entries; item.late += row.late;
    byMonth.set(key, item);
  }
  const lateRate = base.totals.entries ? Math.round(base.totals.late * 10000 / base.totals.entries) / 100 : null;
  const months = [...byMonth.values()];
  const maxEntries = months.length ? Math.max(...months.map(month => month.entries)) : null;
  const monthsWithMostEntries = maxEntries === null ? [] : months.filter(month => month.entries === maxEntries).map(month => month.month);
  const maxDayEntries = base.days.length ? Math.max(...base.days.map(row => row.entries)) : null;
  const daysWithMostEntries = maxDayEntries === null ? [] : base.days.filter(row => row.entries === maxDayEntries).map(row => row.day);
  return { ...base, months, levels, lateByLevel, lateRate, maxEntries, monthsWithMostEntries, maxDayEntries, daysWithMostEntries };
}
