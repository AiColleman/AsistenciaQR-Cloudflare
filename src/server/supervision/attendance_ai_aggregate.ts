import { ValidationError } from '../contracts/errors.js';

type DayCounts = { day: string; expected: number; entries: number; late: number };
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
