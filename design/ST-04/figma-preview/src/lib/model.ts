import { addDays, isWeekend, type ISODate } from './dates'

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type Level = 'primaria' | 'secundaria'
export type Context = 'puerta' | 'aula'
export type Scope = 'puerta' | 'aula' | 'ambos'
export type LevelScope = Level | 'ambos'
export type Effect = 'lectivo' | 'suspension'
export type Classification = 'lectivo' | 'suspension' | 'feriado'
export type Modality = 'lista' | 'hora'

export interface Holiday {
  date: ISODate
  name: string
}

/** Excepción de fecha. Todas tienen la misma precedencia (fecha específica). */
export interface DateException {
  id: string
  date: ISODate
  levels: LevelScope
  scope: Scope
  effect: Effect
  reason: string
  version: number
}

export interface Exemption {
  id: string
  date: ISODate
  level: Level
  scope: Scope
  beneficiary: string
  group: string
  reason: string
  registeredOn: ISODate
  simulated?: boolean
}

export interface TimeWindow {
  apertura: string | null
  tardanza: string | null
  cierre: string | null
}

export interface AulaWindow extends TimeWindow {
  modalidad: Modality | null
}

export interface ShiftSchedule {
  puerta: TimeWindow
  aula: AulaWindow
}

export interface Version {
  number: number
  createdOn: ISODate
  effectiveFrom: ISODate
  author: string
  title: string
  changes: string[]
  simulated?: boolean
  external?: boolean
}

export interface Dataset {
  configured: boolean
  holidays: Holiday[]
  exceptions: DateException[]
  exemptions: Exemption[]
  versions: Version[]
  schedules: Record<Level, ShiftSchedule>
}

/** Cambios simulados en memoria durante la sesión de revisión. */
export interface SimOverlay {
  date: ISODate
  level: Level
  context: Context
  classification: Classification
  reason: string
  version: number
}

export interface SimSchedule {
  level: Level
  effectiveFrom: ISODate
  version: number
  puerta?: TimeWindow
  aula?: AulaWindow
}

export interface Simulation {
  overlays: SimOverlay[]
  schedules: SimSchedule[]
  versions: Version[]
  exemptions: Exemption[]
}

export const EMPTY_SIMULATION: Simulation = { overlays: [], schedules: [], versions: [], exemptions: [] }

/* ------------------------------------------------------------------ */
/* Etiquetas                                                           */
/* ------------------------------------------------------------------ */

export const LEVELS: Level[] = ['primaria', 'secundaria']
export const CONTEXTS: Context[] = ['puerta', 'aula']

export const LEVEL_LABEL: Record<Level, string> = {
  primaria: 'Primaria · Mañana',
  secundaria: 'Secundaria · Tarde',
}
export const LEVEL_NAME: Record<Level, string> = { primaria: 'Primaria', secundaria: 'Secundaria' }
export const SHIFT_NAME: Record<Level, string> = { primaria: 'mañana', secundaria: 'tarde' }
export const LEVEL_SCOPE_LABEL: Record<LevelScope, string> = {
  primaria: 'Primaria · Mañana',
  secundaria: 'Secundaria · Tarde',
  ambos: 'Ambos niveles',
}
export const CONTEXT_LABEL: Record<Context, string> = { puerta: 'Ingreso al colegio', aula: 'Asistencia en aula' }
export const CONTEXT_DESCRIPTION: Record<Context, string> = {
  puerta: 'Registro de ingreso al colegio',
  aula: 'Asistencia diaria de la sección académica',
}
export const SCOPE_LABEL: Record<Scope, string> = {
  puerta: 'Ingreso al colegio',
  aula: 'Asistencia en aula',
  ambos: 'Ambos controles',
}
export const SCOPE_ONLY_LABEL: Record<Scope, string> = {
  puerta: 'Solo ingreso al colegio',
  aula: 'Solo asistencia en aula',
  ambos: 'Ambos controles',
}
export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  lectivo: 'Habrá clases',
  suspension: 'No habrá clases',
  feriado: 'Sin clases · feriado',
}
export const MODALITY_LABEL: Record<Modality, string> = {
  lista: 'Marcación en lista',
  hora: 'Hora de registro en aula',
}

export function scopeContexts(scope: Scope): Context[] {
  return scope === 'ambos' ? ['puerta', 'aula'] : [scope]
}

export function scopeLevels(levels: LevelScope): Level[] {
  return levels === 'ambos' ? ['primaria', 'secundaria'] : [levels]
}

/* ------------------------------------------------------------------ */
/* Datos sintéticos de demostración                                    */
/* ------------------------------------------------------------------ */

export const SCHOOL_YEAR = 2026
/** Fecha de referencia fija de la demostración (no es la fecha real). */
export const TODAY: ISODate = '2026-05-13'
export const DEFAULT_DATE: ISODate = '2026-05-14'
export const YEAR_START: ISODate = '2026-01-01'
export const YEAR_END: ISODate = '2026-12-31'
export const ACCOUNT = 'Administración'

const UNSET: TimeWindow = { apertura: null, tardanza: null, cierre: null }

// National holidays only; compensable non-working days have a different scope.
// Sources: https://www.gob.pe/feriados
// https://elperuano.pe/noticia/291141-semana-santa-2026-en-peru-cuando-sera-el-proximo-fin-de-semana-largo
// https://www.elperuano.pe/noticia/294486-feriados-2026-en-peru-habra-fin-de-semana-largo-por-el-dia-del-trabajo-en-mayo
const PERU_NATIONAL_HOLIDAYS_2026: Holiday[] = [
  { date: '2026-01-01', name: 'Año Nuevo' },
  { date: '2026-04-02', name: 'Jueves Santo' },
  { date: '2026-04-03', name: 'Viernes Santo' },
  { date: '2026-05-01', name: 'Día del Trabajo' },
  { date: '2026-06-07', name: 'Batalla de Arica y Día de la Bandera' },
  { date: '2026-06-29', name: 'San Pedro y San Pablo' },
  { date: '2026-07-23', name: 'Día de la Fuerza Aérea del Perú' },
  { date: '2026-07-28', name: 'Fiestas Patrias' },
  { date: '2026-07-29', name: 'Fiestas Patrias' },
  { date: '2026-08-06', name: 'Batalla de Junín' },
  { date: '2026-08-30', name: 'Santa Rosa de Lima' },
  { date: '2026-10-08', name: 'Combate de Angamos' },
  { date: '2026-11-01', name: 'Día de Todos los Santos' },
  { date: '2026-12-08', name: 'Inmaculada Concepción' },
  { date: '2026-12-09', name: 'Batalla de Ayacucho' },
  { date: '2026-12-25', name: 'Navidad' },
]

const DEMO_EXCEPTIONS: DateException[] = [
  {
    id: 'ex-0529',
    date: '2026-05-29',
    levels: 'ambos',
    scope: 'ambos',
    effect: 'suspension',
    reason: 'Jornada de planificación institucional',
    version: 4,
  },
  {
    id: 'ex-0613',
    date: '2026-06-13',
    levels: 'secundaria',
    scope: 'ambos',
    effect: 'lectivo',
    reason: 'Recuperación de clases',
    version: 4,
  },
  {
    id: 'ex-0626',
    date: '2026-06-26',
    levels: 'ambos',
    scope: 'ambos',
    effect: 'suspension',
    reason: 'Jornada de reflexión docente',
    version: 4,
  },
]

const DEMO_VERSIONS: Version[] = [
  {
    number: 4,
    createdOn: '2026-05-08',
    effectiveFrom: '2026-05-11',
    author: ACCOUNT,
    title: 'Excepciones de fecha para la segunda quincena de mayo',
    changes: [
      'Suspensión de puerta y aula el 29 de mayo para ambos niveles.',
    ],
  },
  {
    number: 2,
    createdOn: '2026-03-20',
    effectiveFrom: '2026-03-23',
    author: ACCOUNT,
    title: 'Modalidad de puntualidad de aula',
    changes: ['Aula: marcación en lista para Primaria y Secundaria.', 'Horarios de puerta y aula: sin cambios (sin configurar).'],
  },
  {
    number: 1,
    createdOn: '2026-02-16',
    effectiveFrom: '2026-03-02',
    author: ACCOUNT,
    title: 'Configuración inicial del año escolar',
    changes: [
      'Días lectivos de lunes a viernes, de marzo a diciembre.',
      'Fechas sin clases identificadas como feriados.',
      'Turnos: Primaria por la mañana y Secundaria por la tarde.',
      'Horarios de puerta y aula: sin configurar.',
    ],
  },
]

export const DEMO_DATASET: Dataset = {
  configured: true,
  holidays: PERU_NATIONAL_HOLIDAYS_2026,
  exceptions: DEMO_EXCEPTIONS,
  exemptions: [],
  versions: DEMO_VERSIONS,
  schedules: {
    primaria: { puerta: { ...UNSET }, aula: { ...UNSET, modalidad: 'lista' } },
    secundaria: { puerta: { ...UNSET }, aula: { ...UNSET, modalidad: 'lista' } },
  },
}

export const EMPTY_DATASET: Dataset = {
  configured: false,
  holidays: [],
  exceptions: [],
  exemptions: [],
  versions: [],
  schedules: {
    primaria: { puerta: { ...UNSET }, aula: { ...UNSET, modalidad: null } },
    secundaria: { puerta: { ...UNSET }, aula: { ...UNSET, modalidad: null } },
  },
}

// Kept empty while legacy, unmounted components still import this export.
export const DEMO_BENEFICIARIES: { id: string; label: string; group: string; level: Level }[] = []

/* ------------------------------------------------------------------ */
/* Clasificación                                                       */
/* ------------------------------------------------------------------ */

export type ContextStatus =
  | { kind: 'sin-config' }
  | { kind: 'corresponde'; recovery?: boolean; reason?: string; simulated?: boolean }
  | { kind: 'suspendido'; reason: string; version: number; simulated?: boolean }
  | { kind: 'feriado'; name: string; simulated?: boolean }
  | { kind: 'no-lectivo' }
  | { kind: 'conflicto'; exceptions: DateException[] }

export function contextStatus(
  ds: Dataset,
  sim: Simulation,
  date: ISODate,
  level: Level,
  context: Context,
): ContextStatus {
  if (!ds.configured) return { kind: 'sin-config' }

  // Un cambio simulado fija explícitamente la clasificación de ese par nivel/contexto.
  const overlay = [...sim.overlays]
    .reverse()
    .find((o) => o.date === date && o.level === level && o.context === context)
  if (overlay) {
    if (overlay.classification === 'feriado') return { kind: 'feriado', name: overlay.reason, simulated: true }
    if (overlay.classification === 'suspension')
      return { kind: 'suspendido', reason: overlay.reason, version: overlay.version, simulated: true }
    return { kind: 'corresponde', recovery: isWeekend(date), reason: overlay.reason, simulated: true }
  }

  const holiday = ds.holidays.find((h) => h.date === date)
  if (holiday) return { kind: 'feriado', name: holiday.name }

  const applicable = ds.exceptions.filter(
    (e) => e.date === date && scopeLevels(e.levels).includes(level) && scopeContexts(e.scope).includes(context),
  )
  const effects = new Set(applicable.map((e) => e.effect))
  // Igual precedencia y efectos contradictorios: no se decide automáticamente.
  if (effects.size > 1) return { kind: 'conflicto', exceptions: applicable }
  if (effects.has('suspension')) {
    const e = applicable[0]
    return { kind: 'suspendido', reason: e.reason, version: e.version }
  }
  if (effects.has('lectivo')) {
    return { kind: 'corresponde', recovery: isWeekend(applicable[0].date), reason: applicable[0].reason }
  }
  if (isWeekend(date)) return { kind: 'no-lectivo' }
  return { kind: 'corresponde' }
}

export type DayTone = 'lectivo' | 'feriado' | 'suspension' | 'parcial' | 'conflicto' | 'no-lectivo' | 'sin-config'

export interface DaySummary {
  tone: DayTone
  label: string
  detail?: string
  puerta: ContextStatus
  aula: ContextStatus
  simulated: boolean
}

function isSimulated(s: ContextStatus) {
  return 'simulated' in s && Boolean(s.simulated)
}

export function daySummary(ds: Dataset, sim: Simulation, date: ISODate, level: Level): DaySummary {
  const puerta = contextStatus(ds, sim, date, level, 'puerta')
  const aula = contextStatus(ds, sim, date, level, 'aula')
  const base = { puerta, aula, simulated: isSimulated(puerta) || isSimulated(aula) }

  if (puerta.kind === 'sin-config') return { ...base, tone: 'sin-config', label: 'Sin configurar' }

  if (puerta.kind === 'conflicto' || aula.kind === 'conflicto') {
    const detail =
      puerta.kind === 'conflicto' && aula.kind === 'conflicto'
        ? 'Puerta y aula'
        : puerta.kind === 'conflicto'
          ? 'En puerta'
          : 'En aula'
    return { ...base, tone: 'sin-config', label: 'Revisar configuración', detail }
  }
  if (puerta.kind === 'feriado' && aula.kind === 'feriado') {
    return { ...base, tone: 'feriado', label: 'Sin clases', detail: 'Feriado' }
  }
  if (puerta.kind === 'feriado' || aula.kind === 'feriado') {
    return {
      ...base,
      tone: 'parcial',
      label: 'Sin clases',
      detail: puerta.kind === 'feriado' ? 'Solo ingreso' : 'Solo aula',
    }
  }

  const ps = puerta.kind === 'suspendido'
  const as = aula.kind === 'suspendido'
  if (ps && as) return { ...base, tone: 'suspension', label: 'Sin clases', detail: 'Ambos controles' }
  if (ps || as) return { ...base, tone: 'parcial', label: 'Sin clases', detail: ps ? 'Solo ingreso' : 'Solo aula' }

  if (puerta.kind === 'no-lectivo' && aula.kind === 'no-lectivo') return { ...base, tone: 'no-lectivo', label: 'Sin clases', detail: 'Fin de semana' }

  const recovery =
    (puerta.kind === 'corresponde' && puerta.recovery) || (aula.kind === 'corresponde' && aula.recovery)
  if (recovery) {
    const partial = puerta.kind === 'no-lectivo' ? ' · solo aula' : aula.kind === 'no-lectivo' ? ' · solo puerta' : ''
    return { ...base, tone: 'lectivo', label: 'Con clases', detail: `Recuperación${partial}` }
  }
  return { ...base, tone: 'lectivo', label: 'Con clases' }
}

export function dayHeadline(summary: DaySummary): string {
  switch (summary.tone) {
    case 'sin-config':
      return summary.label
    case 'conflicto':
      return 'Revisar configuración'
    case 'feriado':
      return 'Sin clases · feriado'
    case 'suspension':
      return 'Sin clases · ambos controles'
    case 'parcial':
      return summary.puerta.kind === 'suspendido' || summary.puerta.kind === 'feriado'
        ? 'Sin registro de ingreso · aula mantiene su calendario'
        : 'Sin clases en aula · ingreso mantiene su calendario'
    case 'no-lectivo':
      return 'Sin clases · fin de semana'
    default:
      return summary.detail ? 'Con clases · recuperación' : 'Con clases'
  }
}

export function statusTitle(s: ContextStatus, context: Context): string {
  switch (s.kind) {
    case 'sin-config':
      return 'Sin configurar'
    case 'corresponde':
      return context === 'puerta' ? 'Corresponde registro de ingreso' : 'Corresponde asistencia de aula'
    case 'suspendido':
      return context === 'puerta' ? 'Sin registro de ingreso en esta fecha' : 'Sin clases en aula en esta fecha'
    case 'feriado':
      return 'Feriado · no corresponde registro'
    case 'no-lectivo':
      return 'Sin clases · no corresponde registro'
    case 'conflicto':
      return 'Requiere revisar la configuración'
  }
}

export function statusShort(s: ContextStatus, context: Context): string {
  switch (s.kind) {
    case 'sin-config':
      return 'Sin configurar'
    case 'corresponde':
      return context === 'puerta' ? 'Corresponde registro' : 'Corresponde asistencia'
    case 'suspendido':
      return 'Sin registro'
    case 'feriado':
      return 'Feriado'
    case 'no-lectivo':
      return 'Sin clases'
    case 'conflicto':
      return 'Revisar configuración'
  }
}

export function exemptionsFor(ds: Dataset, sim: Simulation, date: ISODate, level: Level): Exemption[] {
  return [...ds.exemptions, ...sim.exemptions].filter((e) => e.date === date && e.level === level)
}

/** Synthetic example only; no attendance records are loaded by this prototype. */
export function hasExistingControls(date: ISODate): boolean {
  return date === '2026-05-20'
}

export function requiresReview(date: ISODate) {
  return date <= TODAY || hasExistingControls(date)
}

export function currentVersion(ds: Dataset): Version | undefined {
  return ds.versions
    .filter((v) => v.effectiveFrom <= TODAY)
    .sort((a, b) => b.number - a.number)[0]
}

export function nextVersionNumber(ds: Dataset, sim: Simulation) {
  const all = [...ds.versions, ...sim.versions].map((v) => v.number)
  return (all.length ? Math.max(...all) : 0) + 1
}

/** Horario que rige una fecha para un nivel (incluye versiones simuladas). */
export function scheduleAt(ds: Dataset, sim: Simulation, level: Level, date: ISODate) {
  const base = ds.schedules[level]
  const sims = sim.schedules
    .filter((s) => s.level === level && s.effectiveFrom <= date)
    .sort((a, b) => a.version - b.version)
  let puerta: TimeWindow & { simulated?: boolean } = { ...base.puerta }
  let aula: AulaWindow & { simulated?: boolean } = { ...base.aula }
  for (const s of sims) {
    if (s.puerta) puerta = { ...s.puerta, simulated: true }
    if (s.aula) aula = { ...s.aula, simulated: true }
  }
  return { puerta, aula }
}

export function isWindowUnset(w: TimeWindow) {
  return !w.apertura && !w.tardanza && !w.cierre
}

/* ------------------------------------------------------------------ */
/* Vista previa de cambios de fecha                                    */
/* ------------------------------------------------------------------ */

export interface DateChange {
  date: ISODate
  levels: LevelScope
  scope: Scope
  classification: Classification
  reason: string
}

export interface PreviewRow {
  level: Level
  context: Context
  inScope: boolean
  before: ContextStatus
  after: ContextStatus
  changed: boolean
}

/** Preserve the selected reach for every calendar classification. */
export function effectiveTarget(change: Pick<DateChange, 'levels' | 'scope' | 'classification'>) {
  return { levels: change.levels, scope: change.scope }
}

export function statusFromClassification(change: DateChange, version: number): ContextStatus {
  if (change.classification === 'feriado') return { kind: 'feriado', name: change.reason || 'Feriado' }
  if (change.classification === 'suspension') return { kind: 'suspendido', reason: change.reason, version }
  return { kind: 'corresponde', recovery: isWeekend(change.date) }
}

export function previewDateChange(
  ds: Dataset,
  sim: Simulation,
  change: DateChange,
  version: number,
): PreviewRow[] {
  const target = effectiveTarget(change)
  const contexts = scopeContexts(target.scope)
  const rows: PreviewRow[] = []
  for (const level of scopeLevels(target.levels)) {
    for (const context of CONTEXTS) {
      const before = contextStatus(ds, sim, change.date, level, context)
      const inScope = contexts.includes(context)
      const after = inScope ? statusFromClassification(change, version) : before
      const changed = inScope && before.kind !== after.kind
      rows.push({ level, context, inScope, before, after, changed })
    }
  }
  return rows
}

export function overlaysFromChange(change: DateChange, version: number): SimOverlay[] {
  const target = effectiveTarget(change)
  return scopeLevels(target.levels).flatMap((level) =>
    scopeContexts(target.scope).map((context) => ({
      date: change.date,
      level,
      context,
      classification: change.classification,
      reason: change.reason,
      version,
    })),
  )
}

/* ------------------------------------------------------------------ */
/* Horas                                                               */
/* ------------------------------------------------------------------ */

export function toMinutes(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export const FIRST_FUTURE_DATE = addDays(TODAY, 1)

export function describeChange(change: DateChange, dateText: string): string {
  const target = effectiveTarget(change)
  const scope = SCOPE_LABEL[target.scope].toLowerCase()
  const levels = LEVEL_SCOPE_LABEL[target.levels]
  if (change.classification === 'feriado') return `Sin clases por feriado el ${dateText} · ${levels} · ${scope}`
  if (change.classification === 'suspension') return `Sin clases el ${dateText} · ${levels} · ${scope}`
  return `Con clases el ${dateText} · ${levels} · ${scope}`
}
