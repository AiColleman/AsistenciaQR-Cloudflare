(function () {
  'use strict';
  const dayMs = 86400000;
  const contexts = ['gate', 'classroom'];
  const labels = { school: 'Lectivo', suspended: 'Suspendido', holiday: 'Feriado' };

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Fecha inválida');
    const date = new Date(`${value}T12:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new Error('Fecha inválida');
    }
    return date;
  }

  function offset(value, days) {
    return new Date(parseDate(value).getTime() + days * dayMs).toISOString().slice(0, 10);
  }

  function interval(first, last) {
    parseDate(first);
    parseDate(last);
    const [start, end] = [first, last].sort();
    const result = [];
    for (let cursor = start; cursor <= end; cursor = offset(cursor, 1)) result.push(cursor);
    return result;
  }

  function conditions(value, level) {
    const day = parseDate(value).getUTCDay();
    if (day === 0 || day === 6) return { gate: 'Sin jornada', classroom: 'Sin jornada' };
    if (value === '2026-11-12') return { gate: 'Feriado', classroom: 'Feriado' };
    return {
      gate: value === '2026-11-26' && level === 'secondary' ? 'Suspendido' : 'Lectivo',
      classroom: value === '2026-11-18' && level === 'primary' ? 'Suspendido' : 'Lectivo'
    };
  }

  function preview(first, last, level, scope, change) {
    if (!['primary', 'secondary'].includes(level) || ![...contexts, 'both'].includes(scope) || !labels[change]) {
      throw new Error('Configuración inválida');
    }
    return interval(first, last).map(date => {
      const before = conditions(date, level);
      const after = { ...before };
      for (const context of contexts) {
        if ((scope === 'both' || scope === context) && before[context] !== 'Sin jornada') after[context] = labels[change];
      }
      return { date, before, after, changed: contexts.filter(context => before[context] !== after[context]) };
    });
  }

  globalThis.ST04Calendar = Object.freeze({ parseDate, offset, interval, conditions, preview });
}());
