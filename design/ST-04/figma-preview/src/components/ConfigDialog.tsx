import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarX,
  Check,
  DoorOpen,
  Eye,
  FlaskConical,
  History,
  Lock,
  RefreshCw,
  ServerOff,
  Split,
  TriangleAlert,
  WifiOff,
  X,
} from 'lucide-react'
import { addDays, capitalize, formatLong, formatShort, type ISODate } from '../lib/dates'
import {
  ACCOUNT,
  CONTEXT_DESCRIPTION,
  CONTEXT_LABEL,
  CONTEXTS,
  contextStatus,
  currentVersion,
  FIRST_FUTURE_DATE,
  LEVEL_LABEL,
  LEVEL_NAME,
  LEVEL_SCOPE_LABEL,
  MODALITY_LABEL,
  nextVersionNumber,
  previewDateChange,
  requiresReview,
  scheduleAt,
  SCOPE_LABEL,
  scopeContexts,
  scopeLevels,
  statusShort,
  TODAY,
  toMinutes,
  YEAR_END,
  YEAR_START,
  type AulaWindow,
  type Classification,
  type Context,
  type DateChange,
  type Dataset,
  type Level,
  type LevelScope,
  type Modality,
  type Scope,
  type Simulation,
  type TimeWindow,
} from '../lib/model'
import { CONTEXT_ICON } from './domain'
import {
  Button,
  CloseButton,
  cx,
  describedBy,
  Eyebrow,
  Field,
  FieldError,
  INPUT_CLASS,
  Modal,
  Notice,
  RadioCards,
  Tag,
  Unset,
} from './ui'

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type WizardMode = 'fecha' | 'horarios'
/** 5 = resultado de la demostración */
export type WizardStep = 1 | 2 | 3 | 4 | 5
export type ServerOutcome = 'permiso' | 'conflicto-version' | 'sin-conexion' | 'servidor'

export interface DateDraft {
  date: ISODate
  endDate?: ISODate
  audience?: 'colegio' | 'nivel' | 'turno' | 'seccion'
  section?: string
  calendarReason?: 'suspension' | 'feriado' | 'vacaciones'
  levels: LevelScope
  scope: Scope
  classification: Classification | null
  reason: string
  reviewed: boolean
}

export type ConfigDateChange = DateChange & Pick<DateDraft, 'endDate' | 'audience' | 'section' | 'calendarReason'>

export interface TimeDraft {
  apertura: string
  tardanza: string
  cierre: string
}

export interface ScheduleDraft {
  level: Level
  effectiveFrom: ISODate
  contexts: Scope
  puerta: TimeDraft
  aula: TimeDraft & { modalidad: Modality | '' }
  reason: string
  reviewed: boolean
}

export interface WizardPreset {
  mode: WizardMode
  step: WizardStep
  date?: Partial<DateDraft>
  schedule?: Partial<ScheduleDraft>
  /** Muestra de inmediato los errores del paso inicial. */
  showErrors?: boolean
  touched?: string[]
  /** Respuesta del servidor ya recibida al abrir (estados de revisión). */
  outcome?: ServerOutcome | null
  /** Respuesta que devolverá el servidor simulado al confirmar. */
  forced?: ServerOutcome | null
  hint?: 'preview'
  testValues?: boolean
  resultVersion?: number | null
}

type Errors = Record<string, string>

const STEP_LABELS: Record<WizardMode, string[]> = {
  fecha: ['Cuándo y a quiénes', 'Qué sucederá', 'Revisar', 'Confirmar'],
  horarios: ['Turno y vigencia', 'Horarios', 'Revisar', 'Confirmar'],
}

const STEP_HEADINGS: Record<WizardMode, { title: string; text: string }[]> = {
  fecha: [
    { title: 'Cuándo y a quiénes afecta', text: 'Elige una fecha o un período, su alcance y los controles afectados.' },
    { title: 'Qué sucederá', text: 'Indica si habrá clases en las fechas y el alcance elegidos.' },
    {
      title: 'Revisa el cambio propuesto',
      text: 'Revisa los datos antes de continuar.',
    },
    { title: 'Confirmación', text: 'Escribe el motivo y confirma de forma explícita.' },
  ],
  horarios: [
    {
      title: 'Turno y fecha de vigencia',
      text: 'Elige el turno y la fecha desde la que se aplicará el horario de ingreso.',
    },
    {
      title: 'Horarios',
      text: 'Ingresa las horas de ingreso definidas por el colegio.',
    },
    {
      title: 'Revisa los horarios propuestos',
      text: 'Revisa los horarios antes de continuar.',
    },
    { title: 'Confirmación', text: 'Revisa los horarios y confirma los cambios.' },
  ],
}

const EMPTY_TIMES: TimeDraft = { apertura: '', tardanza: '', cierre: '' }

/* ------------------------------------------------------------------ */
/* Validación                                                          */
/* ------------------------------------------------------------------ */

function toChange(d: DateDraft): ConfigDateChange {
  return {
    date: d.date,
    endDate: d.endDate,
    audience: d.audience,
    section: d.section,
    calendarReason: d.calendarReason,
    levels: d.levels,
    scope: d.scope,
    classification: d.classification ?? 'suspension',
    reason: d.reason.trim(),
  }
}

function datesInDraft(d: DateDraft): ISODate[] {
  const end = d.endDate ?? d.date
  if (!d.date || !end || d.date < '2026-01-01' || end > '2026-12-31' || end < d.date) return []
  const dates: ISODate[] = []
  for (let date = d.date; date <= end && dates.length < 366; date = addDays(date, 1)) dates.push(date)
  return dates
}

function dateRangeLabel(d: DateDraft) {
  if (!d.date) return 'Fecha sin elegir'
  if (d.endDate !== undefined && !d.endDate) return `${capitalize(formatLong(d.date))} · fin sin elegir`
  return d.endDate && d.endDate !== d.date
    ? `${capitalize(formatLong(d.date))} al ${formatLong(d.endDate)}`
    : capitalize(formatLong(d.date))
}

function audienceLabel(d: DateDraft) {
  if (d.audience === 'colegio') return 'Colegio completo · primaria y secundaria'
  if (d.audience === 'seccion') return d.section ? `Sección académica anual · ${d.section} · ${LEVEL_SCOPE_LABEL[d.levels]}` : 'Sección sin elegir'
  if (d.audience === 'turno') return `Turno · ${LEVEL_SCOPE_LABEL[d.levels]}`
  return `Nivel · ${LEVEL_SCOPE_LABEL[d.levels]}`
}

function conflictingDates(d: DateDraft, ds: Dataset, sim: Simulation) {
  const effect = d.classification === 'lectivo' ? 'lectivo' : 'suspension'
  return datesInDraft(d).filter((date) =>
    scopeLevels(d.levels).some((level) =>
      scopeContexts(d.scope).some((context) =>
        contextStatus(ds, sim, date, level, context).kind === 'conflicto' ||
        Boolean(d.classification && ds.exceptions.some((exception) =>
          exception.date === date && scopeLevels(exception.levels).includes(level) &&
          scopeContexts(exception.scope).includes(context) && exception.effect !== effect,
        )) ||
        Boolean(d.classification && sim.overlays.some((overlay) =>
          overlay.date === date && overlay.level === level && overlay.context === context &&
          overlay.classification !== d.classification,
        )),
      ),
    ),
  )
}

function reasonErrors(prefix: string, reason: string, reviewed: boolean, e: Errors) {
  const text = reason.trim()
  if (!text) e[`${prefix}-reason`] = 'Escribe el motivo del cambio.'
  else if (text.length < 8) e[`${prefix}-reason`] = 'Describe el motivo con un poco más de detalle (al menos 8 caracteres).'
  if (!reviewed) e[`${prefix}-reviewed`] = 'Confirma que revisaste el resumen.'
}

function validateDate(step: WizardStep, d: DateDraft, ds: Dataset, sim: Simulation, nextVersion: number): Errors {
  const e: Errors = {}
  if (step === 1) {
    if (!d.date) e['f-date'] = 'Elige una fecha.'
    else if (d.date < YEAR_START || d.date > YEAR_END)
      e['f-date'] = 'Elige una fecha dentro del año escolar.'
    if (d.endDate !== undefined) {
      if (!d.endDate) e['f-end-date'] = 'Elige la fecha final del período.'
      else if (d.endDate < d.date) e['f-end-date'] = 'La fecha final debe ser igual o posterior a la fecha de inicio.'
      else if (d.endDate < YEAR_START || d.endDate > YEAR_END) e['f-end-date'] = 'El período debe quedar dentro del año escolar.'
    }
    if (d.audience === 'seccion') e['f-section'] = 'La configuración por sección todavía no está disponible. Elige otro alcance para continuar.'
  }
  if (step === 2) {
    if (!d.classification) e['f-class'] = 'Indica si habrá clases para continuar.'
    else if (conflictingDates(d, ds, sim).length)
      e['f-class'] = 'Ya existe otra configuración incompatible para estas fechas y este alcance. Revísala antes de continuar; ninguna se elegirá automáticamente.'
    else if (!datesInDraft(d).some((date) => previewDateChange(ds, sim, { ...toChange(d), date }, nextVersion).some((r) => r.changed)))
      e['f-class'] = 'Las fechas ya tienen ese estado en el alcance elegido. Elige otro cambio o cancela.'
  }
  if (step === 4) reasonErrors('f', d.reason, d.reviewed, e)
  return e
}

function needsTardanza(context: Context, d: ScheduleDraft) {
  return context === 'puerta' || d.aula.modalidad === 'hora'
}

function validateSchedule(step: WizardStep, d: ScheduleDraft): Errors {
  const e: Errors = {}
  if (step === 1) {
    if (!d.effectiveFrom) e['s-from'] = 'Elige desde qué fecha regirá la nueva versión.'
    else if (d.effectiveFrom <= TODAY)
      e['s-from'] =
        'Elige una fecha posterior al 13 de mayo de 2026 (fecha de referencia). Una versión nueva no se aplica a jornadas pasadas.'
    else if (d.effectiveFrom > YEAR_END) e['s-from'] = 'Elige una fecha dentro del año escolar.'
  }
  if (step === 2) {
    for (const context of scopeContexts(d.contexts)) {
      const w = d[context]
      const id = (field: string) => `s-${context}-${field}`
      const tard = needsTardanza(context, d)
      if (context === 'aula' && !d.aula.modalidad) e['s-aula-modalidad'] = 'Elige la modalidad de puntualidad de aula.'
      if (!w.apertura)
        e[id('apertura')] =
          context === 'puerta' ? 'Ingresa la hora de inicio del registro.' : 'Ingresa la hora de inicio de la sesión.'
      if (tard && !w.tardanza) e[id('tardanza')] = 'Ingresa la hora desde la que se considera tardanza.'
      if (!w.cierre)
        e[id('cierre')] =
          context === 'puerta' ? 'Ingresa la hora de cierre del registro.' : 'Ingresa la hora de cierre de la sesión.'
      if (w.apertura && w.cierre && toMinutes(w.apertura) >= toMinutes(w.cierre)) {
        e[id('apertura')] = 'La hora de inicio debe ser anterior a la hora de cierre.'
        e[id('cierre')] = 'La hora de cierre debe ser posterior a la hora de inicio.'
      } else if (tard && w.apertura && w.cierre && w.tardanza) {
        const t = toMinutes(w.tardanza)
        if (t < toMinutes(w.apertura) || t > toMinutes(w.cierre))
          e[id('tardanza')] = 'La hora de tardanza debe quedar dentro del horario de registro.'
        else if (t === toMinutes(w.cierre))
          e[id('tardanza')] = 'El caso de tardanza igual al cierre está pendiente de definición. Elige otra hora.'
      }
    }
  }
  if (step === 4 && !d.reviewed) e['s-reviewed'] = 'Confirma que revisaste los horarios.'
  return e
}

/* ------------------------------------------------------------------ */
/* Piezas compartidas                                                  */
/* ------------------------------------------------------------------ */

function ErrorSummary({ errors, summaryRef }: { errors: Errors; summaryRef: RefObject<HTMLDivElement | null> }) {
  const entries = Object.entries(errors)
  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3.5 focus-visible:outline-danger"
    >
      <p className="text-sm font-semibold text-danger">
        {entries.length === 1 ? 'Revisa un campo antes de continuar' : `Revisa ${entries.length} campos antes de continuar`}
      </p>
      <ul className="mt-1.5 space-y-1 text-sm">
        {entries.map(([id, message]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => {
                event.preventDefault()
                const node = document.getElementById(id)
                const focusable =
                  node instanceof HTMLFieldSetElement ? node.querySelector<HTMLElement>('input:not([disabled])') : node
                focusable?.focus()
              }}
              className="text-danger underline underline-offset-2"
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Stepper({
  mode,
  step,
  onJump,
  locked,
}: {
  mode: WizardMode
  step: WizardStep
  onJump: (step: WizardStep) => void
  locked: boolean
}) {
  return (
    <ol aria-label="Pasos de la configuración" className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2">
      {STEP_LABELS[mode].map((label, index) => {
        const n = (index + 1) as WizardStep
        const done = step > n
        const current = step === n
        const canJump = done && !locked && step !== 5
        const content = (
          <>
            <span
              aria-hidden
              className={cx(
                'grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold',
                current && 'bg-burgundy text-white',
                done && 'border border-burgundy/50 bg-white text-burgundy',
                !current && !done && 'border border-line bg-white text-ink-3',
              )}
            >
              {done ? <Check className="size-3.5" /> : n}
            </span>
            <span className={cx('text-[13px]', current ? 'font-semibold text-ink' : done ? 'text-ink-2' : 'text-ink-3')}>
              {label}
              <span className="sr-only">{current ? ' (paso actual)' : done ? ' (completado)' : ' (pendiente)'}</span>
            </span>
          </>
        )
        return (
          <li key={label} aria-current={current ? 'step' : undefined} className="flex items-center gap-2">
            {canJump ? (
              <button
                type="button"
                onClick={() => onJump(n)}
                className="flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-mist"
              >
                {content}
              </button>
            ) : (
              <span className="flex items-center gap-2 px-1 py-0.5">{content}</span>
            )}
            {index < 3 ? <span aria-hidden className="h-px w-5 bg-line" /> : null}
          </li>
        )
      })}
    </ol>
  )
}

function SubHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h4 id={id} className="text-[13px] font-semibold tracking-[0.02em] text-ink">
      {children}
    </h4>
  )
}

function Bullet({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'warn' }) {
  return (
    <li className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
      {tone === 'warn' ? (
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
      ) : (
        <Check className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden />
      )}
      <span>{children}</span>
    </li>
  )
}

function SummaryList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[170px_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-mist px-5 py-4 text-sm">
      {items.map(([term, value]) => (
        <Fragment key={term}>
          <dt className="text-ink-2">{term}</dt>
          <dd className="font-medium text-ink">{value}</dd>
        </Fragment>
      ))}
    </dl>
  )
}

/* ------------------------------------------------------------------ */
/* Pasos: fecha                                                        */
/* ------------------------------------------------------------------ */

function CurrentSituation({ ds, sim, date, levels }: { ds: Dataset; sim: Simulation; date: ISODate; levels: LevelScope }) {
  const version = currentVersion(ds)
  const valid = date && date >= YEAR_START && date <= YEAR_END
  return (
    <div className="rounded-xl bg-mist px-4 py-3.5">
      <p className="text-xs font-semibold text-ink">
        Situación vigente{version ? ` · versión ${version.number}` : ' · sin versión'}
      </p>
      {valid ? (
        <>
          <p className="mt-0.5 text-xs text-ink-2">{capitalize(formatLong(date))}</p>
          <table className="mt-2 w-full text-xs">
            <thead className="sr-only">
              <tr>
                <th>Nivel</th>
                <th>Puerta</th>
                <th>Aula</th>
              </tr>
            </thead>
            <tbody>
              {scopeLevels(levels).map((level) => (
                <tr key={level} className="border-t border-line-soft first:border-t-0">
                  <th scope="row" className="py-1.5 pr-2 text-left font-semibold text-ink">
                    {LEVEL_NAME[level]}
                  </th>
                  {CONTEXTS.map((context) => (
                    <td key={context} className="py-1.5 pr-2 text-ink-2">
                      {CONTEXT_LABEL[context]}: {statusShort(contextStatus(ds, sim, date, level, context), context)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="mt-0.5 text-xs text-ink-2">Elige una fecha válida para ver su situación.</p>
      )}
    </div>
  )
}

function DateStepOne({
  draft,
  set,
  err,
  touch,
  ds,
  sim,
}: {
  draft: DateDraft
  set: (patch: Partial<DateDraft>) => void
  err: (id: string) => string | undefined
  touch: (id: string) => void
  ds: Dataset
  sim: Simulation
}) {
  const period = draft.endDate !== undefined
  const audience = draft.audience ?? (draft.levels === 'ambos' ? 'colegio' : 'nivel')
  const retrospective = datesInDraft(draft).some((date) => date <= TODAY)
  return (
    <div className="space-y-6">
      <RadioCards
        idBase="f-period"
        name="f-period"
        legend="Cuándo"
        columns={2}
        options={[
          { value: 'fecha', label: 'Una fecha', description: 'Un solo día del calendario.' },
          { value: 'periodo', label: 'Un período', description: 'Varias fechas, incluso de meses diferentes.' },
        ]}
        value={period ? 'periodo' : 'fecha'}
        onChange={(value) => set({ endDate: value === 'periodo' ? draft.date : undefined })}
      />
      <div className="grid grid-cols-2 gap-6">
        <Field id="f-date" label={period ? 'Fecha de inicio' : 'Fecha'} required hint="Selecciona una fecha del año escolar." error={err('f-date')}>
          <input
            id="f-date"
            type="date"
            min={YEAR_START}
            max={YEAR_END}
            value={draft.date}
            onChange={(event) => set({ date: event.target.value })}
            onBlur={() => touch('f-date')}
            aria-invalid={err('f-date') ? true : undefined}
            aria-describedby={describedBy('f-date', { hint: true, error: Boolean(err('f-date')) })}
            className={INPUT_CLASS}
          />
        </Field>
        {period ? (
          <Field id="f-end-date" label="Fecha final" required hint="El período incluye ambas fechas." error={err('f-end-date')}>
            <input
              id="f-end-date"
              type="date"
              min={draft.date || YEAR_START}
              max={YEAR_END}
              value={draft.endDate ?? ''}
              onChange={(event) => set({ endDate: event.target.value })}
              onBlur={() => touch('f-end-date')}
              aria-invalid={err('f-end-date') ? true : undefined}
              aria-describedby={describedBy('f-end-date', { hint: true, error: Boolean(err('f-end-date')) })}
              className={INPUT_CLASS}
            />
          </Field>
        ) : <CurrentSituation ds={ds} sim={sim} date={draft.date} levels={draft.levels} />}
      </div>
      {retrospective ? (
        <Notice tone="warn" compact icon={TriangleAlert} title="Incluye una fecha pasada o la fecha de referencia">
          El cambio necesita revisión porque puede afectar registros existentes.
        </Notice>
      ) : null}
      <Field id="f-audience" label="A quiénes afecta" hint="Elige el alcance del cambio.">
        <select
          id="f-audience"
          value={audience}
          onChange={(event) => {
            const next = event.target.value as NonNullable<DateDraft['audience']>
            set({ audience: next, levels: next === 'colegio' ? 'ambos' : draft.levels === 'ambos' ? 'primaria' : draft.levels, section: '' })
          }}
          aria-describedby="f-audience-hint"
          className={INPUT_CLASS}
        >
          <option value="colegio">Colegio completo</option>
          <option value="nivel">Un nivel</option>
          <option value="turno">Un turno</option>
          <option value="seccion">Una sección académica anual</option>
        </select>
      </Field>
      {audience !== 'colegio' ? (
        <RadioCards
          idBase="f-levels"
          name="f-levels"
          legend={audience === 'turno' ? 'Turno' : 'Nivel de la selección'}
          columns={2}
          hint="Primaria funciona por la mañana y secundaria por la tarde; cada selección afecta solo al grupo indicado."
          options={[
            { value: 'primaria', label: 'Primaria · Mañana', description: 'Solo primaria en el turno mañana.' },
            { value: 'secundaria', label: 'Secundaria · Tarde', description: 'Solo secundaria en el turno tarde.' },
          ]}
          value={draft.levels}
          onChange={(levels) => set({ levels })}
        />
      ) : <p className="text-sm text-ink-2">Incluye primaria y secundaria, cada una en su turno.</p>}
      {audience === 'seccion' ? (
        <Field id="f-section" label="Sección académica anual" hint="La configuración por sección todavía no está disponible." error={err('f-section')}>
          <select
            id="f-section"
            value={draft.section ?? ''}
            onChange={(event) => set({ section: event.target.value })}
            onBlur={() => touch('f-section')}
            aria-invalid={err('f-section') ? true : undefined}
            aria-describedby={describedBy('f-section', { hint: true, error: Boolean(err('f-section')) })}
            className={INPUT_CLASS}
          >
            <option value="">Elige una sección</option>
            <option value="Sección de ejemplo A">Sección A · 2026</option>
            <option value="Sección de ejemplo B">Sección B · 2026</option>
          </select>
          <p className="mt-2 text-xs text-ink-2">Para continuar, elige colegio, nivel o turno. No se extenderá un cambio de sección a otras secciones.</p>
        </Field>
      ) : null}
      <RadioCards
        idBase="f-scope"
        name="f-scope"
        legend="Qué control afecta"
        hint="Los controles son independientes. Elegir uno no crea, exige ni completa registros del otro."
        options={[
          { value: 'puerta', label: 'Ingreso al colegio', description: 'Solo el registro de ingreso.', icon: DoorOpen },
          { value: 'aula', label: 'Asistencia en aula', description: 'Solo la asistencia diaria de la sección.', icon: BookOpen },
          { value: 'ambos', label: 'Ambos', description: 'Afecta cada control por su alcance, sin copiar registros.', icon: Split },
        ]}
        value={draft.scope}
        onChange={(scope) => set({ scope })}
      />
    </div>
  )
}

function DateStepTwo({
  draft,
  set,
  err,
  ds,
  sim,
  hint,
  onEditScope,
}: {
  draft: DateDraft
  set: (patch: Partial<DateDraft>) => void
  err: (id: string) => string | undefined
  ds: Dataset
  sim: Simulation
  hint?: 'preview'
  onEditScope: () => void
}) {
  const conflicts = conflictingDates(draft, ds, sim)
  const noClasses = draft.classification !== null && draft.classification !== 'lectivo'
  return (
    <div className="space-y-5">
      {hint === 'preview' ? <Notice tone="info" icon={Eye} compact>Elige el cambio para revisar su alcance.</Notice> : null}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
        <p className="text-sm text-ink">
          <strong className="font-semibold">{dateRangeLabel(draft)}</strong>
          <span className="mt-1 block text-ink-2">{audienceLabel(draft)} · {SCOPE_LABEL[draft.scope]}</span>
        </p>
        <Button variant="ghost" size="sm" onClick={onEditScope}>Cambiar selección</Button>
      </div>
      {conflicts.length ? (
        <Notice tone="danger" icon={TriangleAlert} role="alert" title="Hay configuraciones incompatibles">
          Ya existe otra configuración para estas fechas y este alcance. Revísala antes de continuar.
        </Notice>
      ) : null}
      <RadioCards
        idBase="f-class"
        name="f-class"
        legend="Qué sucederá"
        columns={2}
        options={[
          { value: 'lectivo', label: 'Habrá clases', description: 'Se espera asistencia en los controles elegidos.', icon: CalendarCheck },
          { value: 'sin-clases', label: 'No habrá clases', description: 'No se espera asistencia en los controles elegidos.', icon: CalendarX },
        ]}
        value={draft.classification === 'lectivo' ? 'lectivo' : noClasses ? 'sin-clases' : null}
        onChange={(value) => set({ classification: value === 'lectivo' ? 'lectivo' : draft.calendarReason === 'feriado' ? 'feriado' : 'suspension' })}
        error={err('f-class')}
      />
      {noClasses ? (
        <Field id="f-calendar-reason" label="Tipo de día sin clases" hint="Selecciona la categoría correspondiente.">
          <select
            id="f-calendar-reason"
            value={draft.calendarReason ?? (draft.classification === 'feriado' ? 'feriado' : 'suspension')}
            onChange={(event) => {
              const calendarReason = event.target.value as NonNullable<DateDraft['calendarReason']>
              set({ calendarReason, classification: calendarReason === 'feriado' ? 'feriado' : 'suspension' })
            }}
            aria-describedby="f-calendar-reason-hint"
            className={INPUT_CLASS}
          >
            <option value="suspension">Suspensión de clases</option>
            <option value="feriado">Feriado</option>
            <option value="vacaciones">Vacaciones</option>
          </select>
        </Field>
      ) : null}
      <p className="text-xs leading-relaxed text-ink-2">
        El alcance y los controles elegidos se conservan. Una justificación o una corrección autorizada se gestiona por separado y conserva el hecho registrado.
      </p>
    </div>
  )
}

function DatePreview({
  draft,
  review,
  rebased,
}: {
  draft: DateDraft
  ds: Dataset
  sim: Simulation
  nextVersion: number
  review: boolean
  rebased: boolean
}) {
  const noClasses = draft.classification !== 'lectivo'
  const affected = scopeContexts(draft.scope)
  return (
    <div className="space-y-6">
      {rebased ? <Notice tone="info" icon={RefreshCw} title="Resumen actualizado">Vuelve a revisar los datos antes de confirmar.</Notice> : null}
      {review ? (
        <Notice tone="warn" icon={TriangleAlert} title="Este cambio necesita revisión">
          Puede afectar registros existentes. Revisa el impacto antes de aplicar el cambio.
        </Notice>
      ) : (
        null
      )}
      <SummaryList items={[
        [draft.endDate !== undefined ? 'Período' : 'Fecha', dateRangeLabel(draft)],
        ['Estado propuesto', noClasses ? 'Sin clases' : 'Con clases'],
        ['A quiénes afecta', audienceLabel(draft)],
        ['Controles afectados', SCOPE_LABEL[draft.scope]],
        ...(noClasses ? [['Tipo de día', draft.calendarReason === 'vacaciones' ? 'Vacaciones' : draft.classification === 'feriado' ? 'Feriado' : 'Suspensión de clases'] as [string, ReactNode]] : []),
      ]} />
      <section aria-labelledby="pv-how">
        <SubHeading id="pv-how">Qué sucedería con cada control</SubHeading>
        <div className="mt-3 space-y-3">
          {CONTEXTS.map((context) => {
            const Icon = CONTEXT_ICON[context]
            return (
              <div key={context} className="rounded-xl bg-mist px-4 py-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Icon className="size-4 text-burgundy" aria-hidden />{CONTEXT_LABEL[context]}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">
                  {!affected.includes(context) ? 'No cambia; conserva su configuración.' : noClasses
                    ? 'No se esperaría asistencia en este control para el alcance y las fechas elegidos. No se generarían faltas por ese cambio.'
                    : context === 'puerta'
                      ? 'Se esperaría un ingreso confirmado. Mientras el control esté abierto, la falta de registro es provisional. Al cerrar, se identificaría «Sin ingreso registrado»; una incidencia quedaría «En revisión». Esto no crea una ausencia en aula.'
                      : 'Se esperaría una sesión diaria por sección académica anual. La persona responsable revisa y confirma el cierre. Si la sesión no se inició o está incompleta, permanece pendiente; no se crean faltas automáticamente.'}
                </p>
              </div>
            )
          })}
        </div>
      </section>
      <p className="text-xs leading-relaxed text-ink-2">Los registros históricos se conservan. Este resumen no demuestra que se haya autorizado, calculado o aplicado un cambio.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pasos: horarios                                                     */
/* ------------------------------------------------------------------ */

function ScheduleStepOne({
  draft,
  set,
  err,
  touch,
}: {
  draft: ScheduleDraft
  set: (patch: Partial<ScheduleDraft>) => void
  err: (id: string) => string | undefined
  touch: (id: string) => void
}) {
  return (
    <div className="space-y-6">
      <RadioCards
        idBase="s-level"
        name="s-level"
        legend="Nivel y turno"
        columns={2}
        options={[
          { value: 'primaria', label: 'Primaria · Mañana', description: 'Horarios del turno mañana.' },
          { value: 'secundaria', label: 'Secundaria · Tarde', description: 'Horarios del turno tarde.' },
        ]}
        value={draft.level}
        onChange={(level) => set({ level })}
      />
      <Field
        id="s-from"
        label="Rige desde"
        required
        hint="Primera jornada en la que se aplicará la nueva versión. Debe ser posterior a la fecha de referencia (13 de mayo de 2026)."
        error={err('s-from')}
        className="max-w-[360px]"
      >
        <input
          id="s-from"
          type="date"
          min={FIRST_FUTURE_DATE}
          max={YEAR_END}
          value={draft.effectiveFrom}
          onChange={(event) => set({ effectiveFrom: event.target.value })}
          onBlur={() => touch('s-from')}
          aria-invalid={err('s-from') ? true : undefined}
          aria-describedby={describedBy('s-from', { hint: true, error: Boolean(err('s-from')) })}
          className={INPUT_CLASS}
        />
      </Field>
    </div>
  )
}

function SequenceStep({ label, value, invalid }: { label: string; value: string; invalid?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex h-7 items-center gap-1.5 rounded-md border bg-white px-2 numerals',
        invalid ? 'border-danger text-danger' : 'border-line text-ink',
      )}
    >
      <span className={invalid ? 'text-danger' : 'text-ink-2'}>{label}</span>
      <span className="font-semibold">{value || '—'}</span>
    </span>
  )
}

function Sequence({ window, withTardanza }: { window: TimeDraft; withTardanza: boolean }) {
  const { apertura: a, tardanza: t, cierre: c } = window
  const badOrder = Boolean(a && c && toMinutes(a) >= toMinutes(c))
  const badTardanza = Boolean(
    withTardanza && a && c && t && !badOrder && (toMinutes(t) < toMinutes(a) || toMinutes(t) > toMinutes(c)),
  )
  const pendingBoundary = Boolean(withTardanza && t && c && toMinutes(t) === toMinutes(c))
  const complete = Boolean(a && c && (!withTardanza || t))
  const state = badOrder || badTardanza ? 'invalid' : pendingBoundary ? 'pending' : complete ? 'valid' : 'incomplete'
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-mist px-3 py-2.5 text-xs">
      <span className="font-semibold text-ink">Orden de la jornada</span>
      <SequenceStep label="Inicio" value={a} invalid={badOrder} />
      <ArrowRight className="size-3.5 text-ink-3" aria-hidden />
      {withTardanza ? (
        <>
          <SequenceStep label="Tardanza" value={t} invalid={badTardanza} />
          <ArrowRight className="size-3.5 text-ink-3" aria-hidden />
        </>
      ) : null}
      <SequenceStep label="Cierre" value={c} invalid={badOrder} />
      <span className="ml-auto" aria-live="polite">
        {state === 'invalid' ? (
          <span className="inline-flex items-center gap-1 font-semibold text-danger">
            <X className="size-3.5" aria-hidden />
            {badOrder ? 'El inicio debe ser anterior al cierre' : 'Revisa la hora de tardanza'}
          </span>
        ) : state === 'valid' ? (
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Check className="size-3.5 text-burgundy" aria-hidden />
            Orden válido
          </span>
        ) : state === 'pending' ? (
          <span className="font-semibold text-warn">Tardanza igual al cierre: regla pendiente de definición</span>
        ) : (
          <span className="text-ink-2">Incompleto</span>
        )}
      </span>
    </div>
  )
}

function currentValueHint(value: string | null | undefined) {
  return value ? `Vigente: ${value}` : 'Vigente: sin configurar'
}

function TimeInput({
  id,
  label,
  hint,
  value,
  onChange,
  onBlur,
  error,
  min,
  max,
}: {
  id: string
  label: string
  hint: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
  min?: string
  max?: string
}) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required>
      <input
        id={id}
        type="time"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint: true, error: Boolean(error) })}
        className={cx(INPUT_CLASS, 'numerals')}
      />
    </Field>
  )
}

function TimeFieldset({
  context,
  draft,
  current,
  setTimes,
  setModality,
  err,
  touch,
}: {
  context: Context
  draft: ScheduleDraft
  current: { puerta: TimeWindow; aula: AulaWindow }
  setTimes: (context: Context, patch: Partial<TimeDraft>) => void
  setModality: (modality: Modality) => void
  err: (id: string) => string | undefined
  touch: (id: string) => void
}) {
  const Icon = CONTEXT_ICON[context]
  const w = draft[context]
  const now = current[context]
  const withTardanza = needsTardanza(context, draft)
  const ids = { a: `s-${context}-apertura`, t: `s-${context}-tardanza`, c: `s-${context}-cierre` }
  const level = draft.level
  const shiftWarning =
    w.apertura && (level === 'primaria' ? toMinutes(w.apertura) >= 12 * 60 : toMinutes(w.apertura) < 12 * 60)
  return (
    <fieldset className="min-w-0 rounded-xl border border-line px-5 pt-2 pb-5">
      <legend className="flex items-center gap-2 px-1.5 text-sm font-semibold text-ink">
        <Icon className="size-4 text-burgundy" aria-hidden />
        {CONTEXT_LABEL[context]} · {CONTEXT_DESCRIPTION[context].toLowerCase()}
      </legend>
      {context === 'aula' ? (
        <div className="mt-3">
          <RadioCards
            idBase="s-aula-modalidad"
            name="s-aula-modalidad"
            legend="Modalidad de puntualidad de aula"
            columns={2}
            options={[
              {
                value: 'lista',
                label: MODALITY_LABEL.lista,
                description: 'La persona docente registra presente, tardanza o ausencia al pasar lista. La hora de puerta no se usa.',
              },
              {
                value: 'hora',
                label: MODALITY_LABEL.hora,
                description: 'La tardanza se determina con la hora del registro en aula y el criterio configurado. La hora de puerta no se usa.',
              },
            ]}
            value={draft.aula.modalidad}
            onChange={setModality}
            error={err('s-aula-modalidad')}
          />
        </div>
      ) : null}
      <div className="mt-4 grid grid-cols-3 gap-4">
        <TimeInput
          id={ids.a}
          label={context === 'puerta' ? 'Inicio del registro' : 'Inicio de la sesión'}
          hint={`Desde esta hora se puede registrar. ${currentValueHint(now.apertura)}.`}
          value={w.apertura}
          max={w.cierre || undefined}
          onChange={(apertura) => setTimes(context, { apertura })}
          onBlur={() => touch(ids.a)}
          error={err(ids.a)}
        />
        {withTardanza ? (
          <TimeInput
            id={ids.t}
            label="Tardanza desde"
            hint={`Desde esta hora se considera tardanza. ${currentValueHint(now.tardanza)}.`}
            value={w.tardanza}
            min={w.apertura || undefined}
            max={w.cierre || undefined}
            onChange={(tardanza) => setTimes(context, { tardanza })}
            onBlur={() => touch(ids.t)}
            error={err(ids.t)}
          />
        ) : (
          <div>
            <p className="text-[13px] font-semibold text-ink">Tardanza desde</p>
            <p className="mt-0.5 text-xs text-ink-2">No aplica en esta modalidad.</p>
            <p className="mt-1.5 rounded-lg border border-dashed border-line px-3 py-2 text-xs leading-relaxed text-ink-2">
              En marcación en lista, la persona docente registra la tardanza.
            </p>
          </div>
        )}
        <TimeInput
          id={ids.c}
          label={context === 'puerta' ? 'Cierre del registro' : 'Cierre de la sesión'}
          hint={`Hora en que finaliza el registro. ${currentValueHint(now.cierre)}.`}
          value={w.cierre}
          min={w.apertura || undefined}
          onChange={(cierre) => setTimes(context, { cierre })}
          onBlur={() => touch(ids.c)}
          error={err(ids.c)}
        />
      </div>
      <Sequence window={w} withTardanza={withTardanza} />
      {withTardanza ? <p className="mt-2 text-xs leading-relaxed text-ink-2">La tardanza debe quedar dentro del horario. El caso de tardanza exactamente igual al cierre aún requiere definición.</p> : null}
      {shiftWarning ? (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-warn">
          <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          Revisa el turno: {level === 'primaria' ? 'Primaria funciona por la mañana' : 'Secundaria funciona por la tarde'} y la
          apertura ingresada parece corresponder a {level === 'primaria' ? 'la tarde' : 'la mañana'}. Este aviso no bloquea
          el cambio.
        </p>
      ) : null}
    </fieldset>
  )
}

function schedulePreviewText(context: Context, draft: ScheduleDraft) {
  const w = draft[context]
  if (context === 'puerta')
    return `El registro inicia a las ${w.apertura}; «Tardanza desde» es ${w.tardanza} y el cierre es ${w.cierre}. Mientras el control esté abierto, la falta de registro es provisional. Al cerrar, sin ingreso confirmado se identifica «Sin ingreso registrado»; una incidencia queda «En revisión». Esto no crea una ausencia en aula.`
  if (draft.aula.modalidad === 'lista')
    return 'La persona responsable toma la asistencia de la sección. La puntualidad no se deduce del ingreso por puerta. Una sesión no iniciada o incompleta permanece pendiente.'
  return 'La asistencia de aula es independiente del registro de ingreso. Una sesión no iniciada o incompleta permanece pendiente.'
}

function SchedulePreview({
  draft,
  ds,
  sim,
}: {
  draft: ScheduleDraft
  ds: Dataset
  sim: Simulation
  nextVersion: number
}) {
  const version = currentVersion(ds)
  const before = scheduleAt(ds, sim, draft.level, draft.effectiveFrom)
  const contexts = scopeContexts(draft.contexts)
  const otherLevel: Level = draft.level === 'primaria' ? 'secundaria' : 'primaria'
  const value = (v: string | null | undefined) => (v ? <span className="font-medium numerals">{v}</span> : <Unset />)

  return (
    <div className="space-y-7">
      <section aria-labelledby="sp-class">
        <SubHeading id="sp-class">Cambios en el horario</SubHeading>
        <div className={cx('mt-2 grid gap-6', contexts.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
          {contexts.map((context) => {
            const prev = before[context]
            const next = draft[context]
            const rows: [string, ReactNode, ReactNode][] = []
            if (context === 'aula') {
              rows.push([
                'Modalidad de puntualidad',
                before.aula.modalidad ? MODALITY_LABEL[before.aula.modalidad] : <Unset />,
                draft.aula.modalidad ? MODALITY_LABEL[draft.aula.modalidad] : <Unset />,
              ])
            }
            rows.push([context === 'puerta' ? 'Inicio del registro' : 'Inicio de la sesión', value(prev.apertura), value(next.apertura)])
            rows.push([
              'Tardanza desde',
              value(prev.tardanza),
              needsTardanza(context, draft) ? value(next.tardanza) : <span className="text-ink-2">No aplica</span>,
            ])
            rows.push([context === 'puerta' ? 'Cierre del registro' : 'Cierre de la sesión', value(prev.cierre), value(next.cierre)])
            return (
              <table key={context} className="w-full border-collapse text-sm">
                <caption className="pb-1.5 text-left text-[13px] font-semibold text-ink">{CONTEXT_LABEL[context]}</caption>
                <thead>
                  <tr className="border-b border-line text-left text-[11px] tracking-[0.08em] text-ink-3 uppercase">
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Campo
                    </th>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Antes
                    </th>
                    <th scope="col" className="py-2 font-semibold">{`Propuesta desde ${formatShort(draft.effectiveFrom)}`}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, a, b]) => (
                    <tr key={label} className="border-b border-line-soft">
                      <th scope="row" className="py-2.5 pr-3 text-left font-normal text-ink-2">
                        {label}
                      </th>
                      <td className="py-2.5 pr-3">{a}</td>
                      <td className="py-2.5">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          })}
        </div>
      </section>
      <section aria-labelledby="sp-how">
        <SubHeading id="sp-how">Qué significan estos horarios</SubHeading>
        <div className={cx('mt-2 grid gap-3', contexts.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
          {contexts.map((context) => {
            const Icon = CONTEXT_ICON[context]
            return (
              <div key={context} className="rounded-xl bg-mist px-4 py-3.5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <Icon className="size-4 text-burgundy" aria-hidden />
                  {CONTEXT_LABEL[context]}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{schedulePreviewText(context, draft)}</p>
              </div>
            )
          })}
        </div>
      </section>
      <section aria-labelledby="sp-impact">
        <SubHeading id="sp-impact">Alcance</SubHeading>
        <ul className="mt-2.5 space-y-2">
          <Bullet>
            La configuración se usaría desde el {formatLong(draft.effectiveFrom)} para {LEVEL_LABEL[draft.level]}.
          </Bullet>
          <Bullet>
            Las jornadas anteriores {version ? `conservan la versión ${version.number} y ` : ''}no se recalculan.
          </Bullet>
          {contexts.length === 1 ? (
            <Bullet>{CONTEXT_LABEL[contexts[0] === 'puerta' ? 'aula' : 'puerta']} no cambia.</Bullet>
          ) : null}
          <Bullet>{LEVEL_LABEL[otherLevel]} no cambia.</Bullet>
          <Bullet>En fechas suspendidas o feriados, el horario no se aplica y no se suman faltas.</Bullet>
        </ul>
        <p className="mt-3 text-xs text-ink-2">Los cambios no modifican los registros anteriores.</p>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Confirmación y resultado                                            */
/* ------------------------------------------------------------------ */

function ConfirmStep({
  prefix,
  items,
  reason,
  onReason,
  reviewed,
  onReviewed,
  err,
  touch,
  review,
  reasonLabel,
}: {
  prefix: 'f' | 's'
  items: [string, ReactNode][]
  reason: string
  onReason: (value: string) => void
  reviewed: boolean
  onReviewed: (value: boolean) => void
  err: (id: string) => string | undefined
  touch: (id: string) => void
  review: boolean
  reasonLabel: string
}) {
  const reasonId = `${prefix}-reason`
  const reviewedId = `${prefix}-reviewed`
  const reasonError = err(reasonId)
  const reviewedError = err(reviewedId)
  return (
    <div className="space-y-5">
      <SummaryList items={items} />
      {prefix === 'f' ? <Field
        id={reasonId}
        label={reasonLabel}
        required
        hint={`Describe el motivo del cambio. ${reason.length}/240 caracteres.`}
        error={reasonError}
      >
        <textarea
          id={reasonId}
          rows={3}
          maxLength={240}
          value={reason}
          onChange={(event) => onReason(event.target.value)}
          onBlur={() => touch(reasonId)}
          aria-invalid={reasonError ? true : undefined}
          aria-describedby={describedBy(reasonId, { hint: true, error: Boolean(reasonError) })}
          className={cx(INPUT_CLASS, 'h-auto resize-y py-2.5 leading-relaxed')}
        />
      </Field> : null}
      <div>
        <label
          className={cx(
            'flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy',
            reviewedError ? 'border-danger-line bg-danger-soft/40' : reviewed ? 'border-burgundy bg-peach-faint' : 'border-line',
          )}
        >
          <input
            id={reviewedId}
            type="checkbox"
            checked={reviewed}
            onChange={(event) => onReviewed(event.target.checked)}
            onBlur={() => touch(reviewedId)}
            aria-invalid={reviewedError ? true : undefined}
            aria-describedby={reviewedError ? `${reviewedId}-error` : undefined}
            className="mt-0.5 size-4 shrink-0 accent-burgundy focus-visible:outline-none"
          />
          <span className="text-sm leading-relaxed text-ink">
            {review
              ? 'Revisé el resumen y entiendo que este cambio requiere revisión.'
              : 'Revisé los datos y confirmo que son correctos.'}
          </span>
        </label>
        {reviewedError ? <FieldError id={`${reviewedId}-error`}>{reviewedError}</FieldError> : null}
      </div>
    </div>
  )
}

function OutcomeAlert({
  outcome,
  externalVersion,
  baseVersion,
  onReviewHistory,
  onRebase,
}: {
  outcome: ServerOutcome
  externalVersion?: number
  baseVersion?: number
  onReviewHistory: () => void
  onRebase: () => void
}) {
  switch (outcome) {
    case 'sin-conexion':
      return (
        <Notice role="alert" tone="warn" icon={WifiOff} title="Sin conexión">
          Comprueba tu conexión antes de continuar.
        </Notice>
      )
    case 'servidor':
      return (
        <Notice role="alert" tone="danger" icon={ServerOff} title="El servidor no respondió">
          No se pudo completar la operación. Vuelve a intentarlo.
        </Notice>
      )
    case 'permiso':
      return (
        <Notice role="alert" tone="danger" icon={Lock} title="Permiso denegado">
          <p>
            Tu cuenta no tiene permiso para completar esta acción. Puedes seguir consultando.
          </p>
        </Notice>
      )
    case 'conflicto-version':
      return (
        <Notice
          role="alert"
          tone="warn"
          icon={TriangleAlert}
          title="La configuración cambió mientras revisabas"
          actions={
            <>
              <Button size="sm" variant="secondary" icon={History} onClick={onReviewHistory}>
                {externalVersion ? `Revisar la versión ${externalVersion}` : 'Revisar la versión actual'}
              </Button>
              <Button size="sm" variant="primary" icon={RefreshCw} onClick={onRebase}>
                Volver a previsualizar con la versión actual
              </Button>
            </>
          }
        >
          Mientras revisabas, otra cuenta registró la versión {externalVersion ?? 'más reciente'}. Tu cambio partía
          de la versión {baseVersion ?? 'anterior'} y no se aplicó para no sobrescribirla. Revisa la versión actual y vuelve a
          previsualizar antes de confirmar.
        </Notice>
      )
  }
}

function ResultStep({
  review,
  items,
  headingRef,
}: {
  review: boolean
  items: [string, ReactNode][]
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  return (
    <div className="space-y-5">
      <div role="status" className="rounded-2xl border-2 border-dashed border-burgundy/45 bg-ivory px-6 py-5">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-display text-[26px] leading-tight font-semibold text-burgundy focus:outline-none"
        >
          Cambios preparados
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink">
          {review
            ? 'Este cambio requiere una revisión adicional antes de aplicarse.'
            : 'Revisa el detalle de la configuración.'}
        </p>
      </div>
      <SummaryList items={items} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Diálogo                                                             */
/* ------------------------------------------------------------------ */

export function ConfigDialog({
  preset,
  ds,
  sim,
  connection,
  permissionDenied,
  onClose,
  onConfirmDate,
  onConfirmSchedule,
  onOpenHistory,
  onPermissionDenied,
}: {
  preset: WizardPreset
  ds: Dataset
  sim: Simulation
  connection: 'online' | 'offline'
  permissionDenied: boolean
  onClose: (completed: boolean) => void
  onConfirmDate: (change: ConfigDateChange, review: boolean) => number | null
  onConfirmSchedule: (draft: ScheduleDraft) => number
  onOpenHistory: (closeWizard: boolean) => void
  onPermissionDenied: () => void
}) {
  const mode = preset.mode
  const [step, setStep] = useState<WizardStep>(preset.step)
  const [dateDraft, setDateDraft] = useState<DateDraft>(() => ({
    date: TODAY,
    levels: 'primaria',
    scope: 'ambos',
    classification: null,
    reason: '',
    reviewed: false,
    ...preset.date,
    audience: preset.date?.audience ?? (preset.date?.levels === 'ambos' ? 'colegio' : 'nivel'),
  }))
  const [schedDraft, setSchedDraft] = useState<ScheduleDraft>(() => {
    const level = preset.schedule?.level ?? 'primaria'
    return {
      level,
      effectiveFrom: '',
      puerta: { ...EMPTY_TIMES },
      aula: { ...EMPTY_TIMES, modalidad: ds.schedules[level].aula.modalidad ?? '' },
      reason: '',
      reviewed: false,
      ...preset.schedule,
      contexts: 'puerta',
    }
  })
  const [attempted, setAttempted] = useState<Partial<Record<WizardStep, boolean>>>(
    preset.showErrors ? { [preset.step]: true } : {},
  )
  const [touched, setTouched] = useState<Set<string>>(() => new Set(preset.touched ?? []))
  const [submitting, setSubmitting] = useState(false)
  const [outcome, setOutcome] = useState<ServerOutcome | null>(preset.outcome ?? null)
  const [forced, setForced] = useState<ServerOutcome | null>(preset.forced ?? null)
  const [rebased, setRebased] = useState(false)
  const [resultVersion, setResultVersion] = useState<number | null>(preset.resultVersion ?? null)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const firstRender = useRef(true)
  const scheduleByLevel = useRef<Partial<Record<Level, Pick<ScheduleDraft, 'puerta' | 'aula'>>>>({})

  const nextVersion = nextVersionNumber(ds, sim)
  const version = currentVersion(ds)
  const external = sim.versions.find((v) => v.external)
  const review = mode === 'fecha' && datesInDraft(dateDraft).some(requiresReview)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      if (preset.showErrors) summaryRef.current?.focus()
      return
    }
    stepHeading.current?.focus()
  }, [step, preset.showErrors])

  const errors = mode === 'fecha' ? validateDate(step, dateDraft, ds, sim, nextVersion) : validateSchedule(step, schedDraft)
  const errorCount = Object.keys(errors).length
  const showAll = Boolean(attempted[step])
  const err = (id: string) => (showAll || touched.has(id) ? errors[id] : undefined)
  const touch = (id: string) => setTouched((t) => (t.has(id) ? t : new Set(t).add(id)))
  const setDate = (patch: Partial<DateDraft>) => setDateDraft((d) => ({ ...d, ...patch, reviewed: patch.reviewed ?? false }))
  const setSched = (patch: Partial<ScheduleDraft>) => setSchedDraft((d) => {
    if (patch.level && patch.level !== d.level) {
      scheduleByLevel.current[d.level] = { puerta: d.puerta, aula: d.aula }
      const selected = scheduleByLevel.current[patch.level] ?? {
        puerta: { ...EMPTY_TIMES },
        aula: { ...EMPTY_TIMES, modalidad: ds.schedules[patch.level].aula.modalidad ?? '' },
      }
      return { ...d, ...patch, ...selected, reviewed: false }
    }
    return { ...d, ...patch, reviewed: patch.reviewed ?? false }
  })

  function blockWithErrors() {
    setAttempted((a) => ({ ...a, [step]: true }))
    requestAnimationFrame(() => summaryRef.current?.focus())
  }

  function goNext() {
    if (errorCount) return blockWithErrors()
    setOutcome(null)
    setStep((s) => (s + 1) as WizardStep)
  }

  function goBack() {
    setOutcome(null)
    setStep((s) => Math.max(1, s - 1) as WizardStep)
  }

  function jump(target: WizardStep) {
    if (target < step) {
      setOutcome(null)
      setStep(target)
    }
  }

  function confirm() {
    for (const previous of [1, 2] as const) {
      const previousErrors = mode === 'fecha' ? validateDate(previous, dateDraft, ds, sim, nextVersion) : validateSchedule(previous, schedDraft)
      if (Object.keys(previousErrors).length) {
        setAttempted((a) => ({ ...a, [previous]: true }))
        setStep(previous)
        return
      }
    }
    if (errorCount) return blockWithErrors()
    if (connection === 'offline') {
      setOutcome('sin-conexion')
      return
    }
    setSubmitting(true)
    setOutcome(null)
    timer.current = window.setTimeout(() => {
      setSubmitting(false)
      const response = forced ?? (permissionDenied ? 'permiso' : null)
      if (response) {
        setOutcome(response)
        if (response === 'permiso') onPermissionDenied()
        return
      }
      if (mode === 'fecha') setResultVersion(onConfirmDate(toChange(dateDraft), review))
      else setResultVersion(onConfirmSchedule(schedDraft))
      setStep(5)
    }, 900)
  }

  function rebase() {
    setForced(null)
    setOutcome(null)
    setRebased(true)
    setStep(3)
  }

  const target = { levels: dateDraft.levels, scope: dateDraft.scope }
  const headerLine =
    mode === 'fecha'
      ? `${dateRangeLabel(dateDraft)} · ${audienceLabel(dateDraft)} · ${SCOPE_LABEL[dateDraft.scope]}`
      : `${LEVEL_LABEL[schedDraft.level]} · rige desde ${schedDraft.effectiveFrom ? formatShort(schedDraft.effectiveFrom) : 'sin fecha'} · ${SCOPE_LABEL[schedDraft.contexts]}`

  const dateItems: [string, ReactNode][] = [
    [dateDraft.endDate !== undefined ? 'Período' : 'Fecha', dateRangeLabel(dateDraft)],
    ['A quiénes afecta', audienceLabel(dateDraft)],
    ['Controles afectados', SCOPE_LABEL[target.scope]],
    ['Qué sucederá', dateDraft.classification ? dateDraft.classification === 'lectivo' ? 'Habrá clases' : 'No habrá clases' : '—'],
    [
      'Resultado',
      review ? 'Necesita revisión' : 'Listo para confirmar',
    ],
  ]
  const scheduleItems: [string, ReactNode][] = [
    ['Nivel y turno', LEVEL_LABEL[schedDraft.level]],
    ['Controles afectados', SCOPE_LABEL[schedDraft.contexts]],
    ['Rige desde', schedDraft.effectiveFrom ? capitalize(formatLong(schedDraft.effectiveFrom)) : '—'],
  ]
  const resultItems: [string, ReactNode][] =
    mode === 'fecha'
      ? review
        ? [
            ['Propuesta', `${dateDraft.classification === 'lectivo' ? 'Con clases' : 'Sin clases'} · ${SCOPE_LABEL[target.scope]}`],
            ['Fecha o período', dateRangeLabel(dateDraft)],
            ['A quiénes afecta', audienceLabel(dateDraft)],
            ['Estado', 'No aplicada · requeriría revisión'],
            ['Motivo', dateDraft.reason.trim() || '—'],
          ]
        : [
            ['Rige para', dateRangeLabel(dateDraft)],
            ['Cambio', `${dateDraft.classification === 'lectivo' ? 'Con clases' : 'Sin clases'} · ${SCOPE_LABEL[target.scope]}`],
            ['A quiénes afecta', audienceLabel(dateDraft)],
            ['Motivo', dateDraft.reason.trim() || '—'],
          ]
      : [
          ['Rige desde', capitalize(formatLong(schedDraft.effectiveFrom))],
          ['Cambio', `Horarios de ${SCOPE_LABEL[schedDraft.contexts].toLowerCase()} · ${LEVEL_LABEL[schedDraft.level]}`],
        ]

  const heading = step <= 4 ? STEP_HEADINGS[mode][step - 1] : null
  const primaryLabels = ['Continuar', 'Revisar propuesta', 'Continuar a la confirmación']

  return (
    <Modal variant="center" labelledBy="wizard-title" describedBy="wizard-context" onClose={() => onClose(step === 5)}>
      <header className="shrink-0 border-b border-line px-7 pt-6 pb-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Eyebrow>{mode === 'fecha' ? 'Calendario escolar' : 'Horarios'}</Eyebrow>
            <h2
              id="wizard-title"
              data-autofocus
              tabIndex={-1}
              className="mt-1.5 font-display text-[26px] leading-tight font-semibold text-ink focus:outline-none"
            >
              {mode === 'fecha' ? dateDraft.endDate !== undefined ? 'Configurar período' : 'Configurar fecha' : 'Configurar horarios'}
            </h2>
            <p id="wizard-context" className="mt-1 text-sm text-ink-2">
              {headerLine}
            </p>
          </div>
          <CloseButton onClick={() => onClose(step === 5)} label="Cerrar y volver al calendario" />
        </div>
        <Stepper mode={mode} step={step} onJump={jump} locked={submitting} />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        {heading ? (
          <div className="mb-5">
            <h3 ref={stepHeading} tabIndex={-1} className="text-lg font-semibold text-ink focus:outline-none">
              {heading.title}
            </h3>
            <p className="mt-0.5 text-sm text-ink-2">{heading.text}</p>
          </div>
        ) : null}

        {showAll && errorCount && step <= 4 ? (
          <div className="mb-5">
            <ErrorSummary errors={errors} summaryRef={summaryRef} />
          </div>
        ) : null}

        {mode === 'fecha' && step === 1 ? (
          <DateStepOne draft={dateDraft} set={setDate} err={err} touch={touch} ds={ds} sim={sim} />
        ) : null}
        {mode === 'fecha' && step === 2 ? (
          <DateStepTwo
            draft={dateDraft}
            set={setDate}
            err={err}
            ds={ds}
            sim={sim}
            hint={preset.hint}
            onEditScope={() => jump(1)}
          />
        ) : null}
        {mode === 'fecha' && step === 3 ? (
          <DatePreview draft={dateDraft} ds={ds} sim={sim} nextVersion={nextVersion} review={review} rebased={rebased} />
        ) : null}

        {mode === 'horarios' && step === 1 ? (
          <ScheduleStepOne draft={schedDraft} set={setSched} err={err} touch={touch} />
        ) : null}
        {mode === 'horarios' && step === 2 ? (
          <div className="space-y-5">
            {scopeContexts(schedDraft.contexts).map((context) => (
              <TimeFieldset
                key={context}
                context={context}
                draft={schedDraft}
                current={scheduleAt(ds, sim, schedDraft.level, schedDraft.effectiveFrom || FIRST_FUTURE_DATE)}
                setTimes={(ctx, patch) => setSchedDraft((d) => ({ ...d, [ctx]: { ...d[ctx], ...patch }, reviewed: false }))}
                setModality={(modalidad) => setSchedDraft((d) => ({ ...d, aula: { ...d.aula, modalidad }, reviewed: false }))}
                err={err}
                touch={touch}
              />
            ))}
          </div>
        ) : null}
        {mode === 'horarios' && step === 3 ? (
          <SchedulePreview draft={schedDraft} ds={ds} sim={sim} nextVersion={nextVersion} />
        ) : null}

        {step === 4 ? (
          <ConfirmStep
            prefix={mode === 'fecha' ? 'f' : 's'}
            items={mode === 'fecha' ? dateItems : scheduleItems}
            reason={mode === 'fecha' ? dateDraft.reason : schedDraft.reason}
            onReason={(reason) => (mode === 'fecha' ? setDate({ reason }) : setSched({ reason }))}
            reviewed={mode === 'fecha' ? dateDraft.reviewed : schedDraft.reviewed}
            onReviewed={(reviewed) => (mode === 'fecha' ? setDate({ reviewed }) : setSched({ reviewed }))}
            err={err}
            touch={touch}
            review={review}
            reasonLabel={
              mode === 'fecha' && dateDraft.classification === 'feriado' ? 'Nombre o motivo del feriado' : 'Motivo del cambio'
            }
          />
        ) : null}
        {step === 4 && outcome ? (
          <div className="mt-5">
            <OutcomeAlert
              outcome={outcome}
              externalVersion={external?.number}
              baseVersion={version?.number}
              onReviewHistory={() => onOpenHistory(false)}
              onRebase={rebase}
            />
          </div>
        ) : null}

        {step === 5 ? <ResultStep review={review} items={resultItems} headingRef={stepHeading} /> : null}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-line bg-mist px-7 py-4">
        <span />
        <div className="flex items-center gap-2">
          {step < 5 ? (
            <Button variant="quiet" onClick={() => onClose(false)} disabled={submitting}>
              Cancelar
            </Button>
          ) : null}
          {step > 1 && step < 5 ? (
            <Button variant="secondary" icon={ArrowLeft} onClick={goBack} disabled={submitting}>
              Atrás
            </Button>
          ) : null}
          {step < 4 ? (
            <Button variant="primary" iconRight={ArrowRight} onClick={goNext} className="min-w-[228px]">
              {primaryLabels[step - 1]}
            </Button>
          ) : null}
          {step === 4 ? (
            <Button
              variant="primary"
              icon={Check}
              onClick={confirm}
              loading={submitting}
              loadingLabel="Preparando…"
              className="min-w-[228px]"
            >
              {review ? 'Continuar con la revisión' : 'Confirmar'}
            </Button>
          ) : null}
          {step === 5 ? (
            <>
              {!review ? (
                <Button variant="secondary" icon={History} onClick={() => onOpenHistory(true)}>
                  Ver en el historial de versiones
                </Button>
              ) : null}
              <Button variant="primary" onClick={() => onClose(true)} className="min-w-[200px]">
                Volver al calendario
              </Button>
            </>
          ) : null}
        </div>
      </footer>
    </Modal>
  )
}
