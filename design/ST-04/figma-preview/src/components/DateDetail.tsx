import { CalendarCog, ChevronRight, Clock, Flag, TriangleAlert } from 'lucide-react'
import { addDays, capitalize, formatLong, MONTHS, MONTHS_SHORT, parseISO, WEEKDAYS, weekdayOf, type ISODate } from '../lib/dates'
import {
  dayHeadline,
  daySummary,
  isWindowUnset,
  LEVEL_LABEL,
  scheduleAt,
  TODAY,
  YEAR_END,
  type Dataset,
  type DaySummary,
  type Level,
  type Simulation,
} from '../lib/model'
import { Button, cx, Notice, Tag, type TagTone } from './ui'

function headlineTone(summary: DaySummary): TagTone {
  switch (summary.tone) {
    case 'feriado': return 'peach'
    case 'suspension':
    case 'parcial': return 'burgundy'
    case 'conflicto': return 'warn'
    default: return 'neutral'
  }
}

function dayReasons(summary: DaySummary) {
  return [...new Set([summary.puerta, summary.aula].flatMap((status) => {
    if (status.kind === 'feriado') return [status.name]
    if (status.kind === 'suspendido') return [status.reason]
    if (status.kind === 'corresponde' && status.recovery) return [status.reason || 'Recuperación de clases']
    return []
  }).filter((reason) => reason.trim()))]
}

export function DateDetail({
  ds,
  sim,
  level,
  date,
  onConfigure,
  onResolve,
  onConfigureSchedule,
  onSelectDate,
}: {
  ds: Dataset
  sim: Simulation
  level: Level
  date: ISODate
  onConfigure: () => void
  onResolve: () => void
  onConfigureSchedule: () => void
  onSelectDate: (date: ISODate) => void
}) {
  const summary = daySummary(ds, sim, date, level)
  const schedule = scheduleAt(ds, sim, level, date)
  const parts = parseISO(date)
  const isToday = date === TODAY
  const isPast = date < TODAY
  const reasons = dayReasons(summary)
  const isHoliday = summary.puerta.kind === 'feriado' || summary.aula.kind === 'feriado'
  const hasConflict = summary.puerta.kind === 'conflicto' || summary.aula.kind === 'conflicto'
  const entryApplies = summary.puerta.kind === 'corresponde' || summary.puerta.kind === 'sin-config' || summary.puerta.kind === 'conflicto'
  const unsetSchedule = isWindowUnset(schedule.puerta)
  const milestones = [
    { label: 'Apertura', value: schedule.puerta.apertura },
    { label: 'Tardanza', value: schedule.puerta.tardanza },
    { label: 'Cierre', value: schedule.puerta.cierre },
  ]
  const upcoming: { date: ISODate; reason: string; holiday: boolean }[] = []
  const agendaStart = date > TODAY ? date : TODAY
  if (ds.configured) {
    for (let next = addDays(agendaStart, 1); next <= YEAR_END && upcoming.length < 3; next = addDays(next, 1)) {
      const nextSummary = daySummary(ds, sim, next, level)
      if (nextSummary.tone === 'feriado' || nextSummary.tone === 'suspension') {
        upcoming.push({
          date: next,
          reason: dayReasons(nextSummary).join(' · ') || 'Sin clases',
          holiday: nextSummary.tone === 'feriado',
        })
      }
    }
  }

  return (
    <section aria-labelledby="detail-title" className="min-w-0">
      <div className="flex items-center gap-4">
        <span aria-hidden className={cx(
          'grid h-20 w-[72px] shrink-0 place-items-center rounded-xl font-display text-[42px] leading-none numerals',
          summary.tone === 'lectivo' ? 'bg-[#edf7ef] text-[#356344]' : isHoliday ? 'bg-[#fff3d6] text-[#805314]' : 'bg-mist text-burgundy',
        )}>{parts.d}</span>
        <div className="min-w-0">
          <h2 id="detail-title" className="font-display text-[25px] leading-tight font-semibold text-ink">
            {capitalize(WEEKDAYS[weekdayOf(date)])}
            <span className="sr-only"> {parts.d} de</span>
            <span className="mt-1 block font-sans text-sm font-normal text-ink-2">{capitalize(MONTHS[parts.m - 1])} de {parts.y}</span>
          </h2>
          <p className="mt-1.5 text-xs text-ink-2">{LEVEL_LABEL[level]}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {isPast ? <Tag tone="outline">Solo consulta</Tag> : isToday ? <Tag tone="outline">Fecha de referencia</Tag> : null}
        <Tag tone={headlineTone(summary)}>{dayHeadline(summary)}</Tag>
      </div>

      {reasons.length ? (
        <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink-2">
          {isHoliday ? <Flag className="mt-0.5 size-4 shrink-0 text-[#8a5a15]" aria-hidden /> : null}
          {reasons.join(' · ')}
        </p>
      ) : null}

      {hasConflict ? (
        <Notice tone="warn" icon={TriangleAlert} className="mt-4" title="Revisar configuración">
          Hay cambios incompatibles para esta fecha.
        </Notice>
      ) : null}

      {!isPast ? (
        <Button variant="secondary" size="compact" className="mt-4 w-full justify-center" icon={hasConflict ? TriangleAlert : CalendarCog} onClick={hasConflict ? onResolve : onConfigure}>
          {hasConflict ? 'Revisar configuración' : 'Configurar esta fecha'}
        </Button>
      ) : null}

      <section aria-labelledby="entry-timeline-title" className="mt-6 border-t border-line-soft pt-5">
        <h3 id="entry-timeline-title" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Clock className="size-4 text-burgundy" aria-hidden /> Horario de ingreso
        </h3>
        {entryApplies ? (
          <>
            <div className="relative mt-5">
              <span aria-hidden className="absolute top-1 right-[16.666%] left-[16.666%] h-px bg-line" />
              <dl className="relative grid grid-cols-3 gap-2 text-center">
                {milestones.map((item) => (
                  <div key={item.label}>
                    <dt className="flex flex-col items-center text-[11px] text-ink-2">
                      <span aria-hidden className={cx('mb-2.5 size-2 rounded-full ring-4 ring-white', item.value ? 'bg-burgundy' : 'border border-line bg-white')} />
                      {item.label}
                    </dt>
                    <dd className={cx('mt-1 text-[18px] font-medium numerals', item.value ? 'text-ink' : 'text-ink-3')}>{item.value || '—:—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {unsetSchedule ? <p className="mt-3 text-center text-xs text-ink-2">Horario sin configurar</p> : null}
            {unsetSchedule && !isPast ? (
              <div className="mt-1 flex justify-center">
                <Button variant="quiet" size="sm" onClick={onConfigureSchedule}>Configurar horario</Button>
              </div>
            ) : null}
          </>
        ) : <p className="mt-3 text-sm text-ink-2">No corresponde ingreso en esta fecha.</p>}
      </section>

      <section aria-labelledby="upcoming-dates-title" className="mt-6 border-t border-line-soft pt-5">
        <h3 id="upcoming-dates-title" className="font-display text-[20px] font-semibold text-ink">Próximas fechas sin clases</h3>
        {upcoming.length ? (
          <ul className="mt-2 divide-y divide-line-soft">
            {upcoming.map((item) => {
              const next = parseISO(item.date)
              return (
                <li key={item.date}>
                  <button type="button" onClick={() => onSelectDate(item.date)} aria-label={`${capitalize(formatLong(item.date))}. ${item.reason}. Ver fecha.`}
                    className="group flex w-full items-center gap-3 rounded-lg py-3 text-left transition-colors hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy">
                    <span aria-hidden className={cx('flex w-11 shrink-0 flex-col items-center rounded-lg py-1.5', item.holiday ? 'bg-[#fff3d6] text-[#805314]' : 'bg-mist text-ink-2')}>
                      <span className="font-display text-[23px] leading-none numerals">{next.d}</span>
                      <span className="mt-1 text-[10px] font-medium uppercase">{MONTHS_SHORT[next.m - 1]}</span>
                    </span>
                    <span className="min-w-0 flex-1 text-[13px] leading-relaxed font-medium text-ink">{item.reason}</span>
                    <ChevronRight className="size-4 shrink-0 text-ink-3 group-hover:text-burgundy" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : <p className="mt-3 text-sm text-ink-2">{ds.configured ? 'No hay más feriados ni suspensiones programadas este año.' : 'Configura el calendario para ver las próximas fechas.'}</p>}
      </section>
    </section>
  )
}
