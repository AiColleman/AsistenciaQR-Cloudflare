export type ISODate = string

export const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'setiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const

export const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'set',
  'oct',
  'nov',
  'dic',
] as const

export const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const
export const WEEKDAYS_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] as const
/** Orden de columnas de una semana que empieza el lunes (índices de día JS). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

export function toISO(y: number, m: number, d: number): ISODate {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function parseISO(date: ISODate) {
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d }
}

function utc(date: ISODate) {
  const { y, m, d } = parseISO(date)
  return new Date(Date.UTC(y, m - 1, d))
}

export function weekdayOf(date: ISODate) {
  return utc(date).getUTCDay()
}

export function isWeekend(date: ISODate) {
  const w = weekdayOf(date)
  return w === 0 || w === 6
}

export function addDays(date: ISODate, n: number): ISODate {
  const t = utc(date)
  t.setUTCDate(t.getUTCDate() + n)
  return toISO(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

export function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function addMonthsClamped(date: ISODate, n: number): ISODate {
  const { y, m, d } = parseISO(date)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = (total % 12) + 1
  return toISO(ny, nm, Math.min(d, daysInMonth(ny, nm)))
}

export function isSameMonth(date: ISODate, y: number, m: number) {
  const p = parseISO(date)
  return p.y === y && p.m === m
}

/** Semanas (lunes a domingo) que cubren el mes indicado. */
export function monthWeeks(y: number, m: number): ISODate[][] {
  const first = toISO(y, m, 1)
  const offset = (weekdayOf(first) + 6) % 7
  const start = addDays(first, -offset)
  const count = Math.ceil((offset + daysInMonth(y, m)) / 7)
  return Array.from({ length: count }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)),
  )
}

export function clampDate(date: ISODate, min: ISODate, max: ISODate): ISODate {
  if (date < min) return min
  if (date > max) return max
  return date
}

export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "jueves 14 de mayo de 2026" */
export function formatLong(date: ISODate) {
  const { y, m, d } = parseISO(date)
  return `${WEEKDAYS[weekdayOf(date)]} ${d} de ${MONTHS[m - 1]} de ${y}`
}

/** "jueves 14 de mayo" */
export function formatDayMonth(date: ISODate) {
  const { m, d } = parseISO(date)
  return `${WEEKDAYS[weekdayOf(date)]} ${d} de ${MONTHS[m - 1]}`
}

/** "14 may 2026" */
export function formatShort(date: ISODate) {
  const { y, m, d } = parseISO(date)
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`
}

/** "jue 14 may" */
export function formatCompact(date: ISODate) {
  const { m, d } = parseISO(date)
  return `${WEEKDAYS_SHORT[weekdayOf(date)]} ${d} ${MONTHS_SHORT[m - 1]}`
}

/** "11–13 may 2026" o "23 mar – 1 may 2026" */
export function formatRange(from: ISODate, to: ISODate) {
  if (from === to) return formatShort(from)
  const a = parseISO(from)
  const b = parseISO(to)
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MONTHS_SHORT[b.m - 1]} ${b.y}`
  return `${a.d} ${MONTHS_SHORT[a.m - 1]} – ${b.d} ${MONTHS_SHORT[b.m - 1]} ${b.y}`
}
