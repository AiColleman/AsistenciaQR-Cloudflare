import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { BookOpen, CalendarX, ChevronLeft, ChevronRight, CircleDashed, Flag, Minus, Split, TriangleAlert } from 'lucide-react'
import {
  addDays,
  addMonthsClamped,
  capitalize,
  clampDate,
  formatLong,
  isSameMonth,
  MONTHS,
  monthWeeks,
  parseISO,
  toISO,
  WEEK_ORDER,
  WEEKDAYS,
  WEEKDAYS_SHORT,
  weekdayOf,
  type ISODate,
} from '../lib/dates'
import {
  dayHeadline,
  daySummary,
  LEVEL_LABEL,
  TODAY,
  YEAR_END,
  YEAR_START,
  type Dataset,
  type DaySummary,
  type DayTone,
  type Level,
  type Simulation,
} from '../lib/model'
import { Button, cx, IconButton } from './ui'

export interface MonthView {
  y: number
  m: number
}

const FIRST_MONTH = toISO(2026, 1, 1)
const LAST_MONTH = toISO(2026, 12, 1)

const TONE_BG: Record<DayTone, string> = {
  lectivo: 'bg-[#edf7ef] hover:bg-[#e0efe3]',
  'no-lectivo': 'bg-[#f4f3f1] hover:bg-[#eceae7]',
  feriado: 'bg-[#fff3d6] hover:bg-[#ffebbc]',
  suspension: 'bg-[#f4f3f1] hover:bg-[#eceae7]',
  parcial: 'bg-[#f5f5ef] hover:bg-[#ebeddf]',
  conflicto: 'bg-warn-soft hover:bg-[#f7e7d5]',
  'sin-config': 'bg-white hover:bg-mist',
}

function DayStatusMark({ tone }: { tone: DayTone }) {
  const Icon = {
    lectivo: BookOpen,
    'no-lectivo': Minus,
    feriado: Flag,
    suspension: CalendarX,
    parcial: Split,
    conflicto: TriangleAlert,
    'sin-config': CircleDashed,
  }[tone]
  return <Icon className={cx('size-3.5', tone === 'lectivo' ? 'text-[#356344]' : tone === 'feriado' ? 'text-[#8a5a15]' : 'text-ink-2')} aria-hidden />
}

function dayReason(summary: DaySummary) {
  const reasons = [summary.puerta, summary.aula].flatMap((status) => {
    if (status.kind === 'feriado') return [status.name]
    if (status.kind === 'suspendido') return [status.reason]
    if (status.kind === 'corresponde' && status.recovery) return [status.reason || 'Recuperación de clases']
    return []
  }).filter((reason) => reason.trim())
  return [...new Set(reasons)].join(' · ') || (summary.tone === 'suspension' ? 'Sin clases' : '')
}

function monthName(view: MonthView) {
  return `${MONTHS[view.m - 1]} de ${view.y}`
}

function shiftMonth(view: MonthView, n: number): MonthView {
  const p = parseISO(addMonthsClamped(toISO(view.y, view.m, 1), n))
  return { y: p.y, m: p.m }
}

export function DayLabel({ summary, onPattern = false }: { summary: Pick<DaySummary, 'tone' | 'label'>; onPattern?: boolean }) {
  // Etiqueta textual siempre visible: el color y la trama solo refuerzan el estado.
  const backing = onPattern ? 'rounded-sm bg-white px-1 -mx-1' : ''
  switch (summary.tone) {
    case 'lectivo':
      return <span className="text-[11px] leading-4 font-medium text-ink-2">Con clases</span>
    case 'no-lectivo':
      return <span className="text-[11px] leading-4 text-ink-3">Sin clases</span>
    case 'feriado':
      return <span className="text-[11px] leading-4 font-semibold text-burgundy">Sin clases</span>
    case 'suspension':
    case 'parcial':
      return <span className={cx('text-[11px] leading-4 font-semibold text-burgundy', backing)}>Sin clases</span>
    case 'conflicto':
      return <span className="text-[11px] leading-4 text-ink-2">Revisar configuración</span>
    default:
      return <span className="text-[11px] leading-4 text-ink-3">{summary.label}</span>
  }
}

const SWATCH: Record<'lectivo' | 'feriado' | 'no-lectivo', string> = {
  lectivo: 'bg-[#edf7ef] border-[#9abfa3]',
  feriado: 'bg-[#fff3d6] border-[#d6b570]',
  'no-lectivo': 'bg-[#f4f3f1] border-line',
}

function LegendItem({ swatch, mark, term, children }: { swatch?: keyof typeof SWATCH; mark?: ReactNode; term: string; children: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="flex h-[18px] w-[18px] shrink-0 items-center">
        {swatch ? <span aria-hidden className={cx('grid size-[18px] place-items-center rounded-[4px] border', SWATCH[swatch])}>{mark}</span> : mark}
      </span>
      <span className="leading-[18px]">
        <span className="font-semibold text-ink">{term}</span>
        <span className="text-ink-2"> · {children}</span>
      </span>
    </li>
  )
}

export function TodayMark() {
  return (
    <span className="inline-flex h-[18px] items-center rounded-full bg-burgundy px-1.5 text-[10px] leading-none font-semibold text-white">
      Referencia
    </span>
  )
}


export function Calendar({
  ds,
  sim,
  level,
  view,
  onViewChange,
  selected,
  onSelect,
}: {
  ds: Dataset
  sim: Simulation
  level: Level
  view: MonthView
  onViewChange: (view: MonthView) => void
  selected: ISODate
  onSelect: (date: ISODate) => void
}) {
  const weeks = monthWeeks(view.y, view.m)
  const [focusDate, setFocusDate] = useState<ISODate>(selected)
  const buttons = useRef(new Map<ISODate, HTMLButtonElement>())
  const pendingFocus = useRef(false)

  useEffect(() => {
    setFocusDate(selected)
  }, [selected])

  useEffect(() => {
    if (!pendingFocus.current) return
    pendingFocus.current = false
    buttons.current.get(focusDate)?.focus()
  }, [focusDate, view])

  // Índice de tabulación itinerante: una sola fecha del mes visible recibe el foco con Tab.
  const tabTarget = isSameMonth(focusDate, view.y, view.m)
    ? focusDate
    : isSameMonth(selected, view.y, view.m)
      ? selected
      : toISO(view.y, view.m, 1)

  const firstOfView = toISO(view.y, view.m, 1)
  const canPrev = firstOfView > FIRST_MONTH
  const canNext = firstOfView < LAST_MONTH

  function moveFocus(target: ISODate) {
    const next = clampDate(target, YEAR_START, YEAR_END)
    const p = parseISO(next)
    if (p.y !== view.y || p.m !== view.m) onViewChange({ y: p.y, m: p.m })
    if (next === focusDate) {
      buttons.current.get(next)?.focus()
      return
    }
    pendingFocus.current = true
    setFocusDate(next)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: ISODate) {
    const offset = (weekdayOf(date) + 6) % 7
    let target: ISODate | null = null
    switch (event.key) {
      case 'ArrowRight':
        target = addDays(date, 1)
        break
      case 'ArrowLeft':
        target = addDays(date, -1)
        break
      case 'ArrowDown':
        target = addDays(date, 7)
        break
      case 'ArrowUp':
        target = addDays(date, -7)
        break
      case 'Home':
        target = addDays(date, -offset)
        break
      case 'End':
        target = addDays(date, 6 - offset)
        break
      case 'PageUp':
        target = addMonthsClamped(date, -1)
        break
      case 'PageDown':
        target = addMonthsClamped(date, 1)
        break
      default:
        return
    }
    event.preventDefault()
    moveFocus(target)
  }

  return (
    <section aria-labelledby="calendar-title" className="min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="calendar-title" className="font-display text-[28px] leading-none font-semibold tracking-[-0.01em]">
            {capitalize(MONTHS[view.m - 1])} <span className="font-normal text-ink-3">{view.y}</span>
          </h2>
          <p className="mt-2 text-[13px] text-ink-2">
            Calendario escolar · {LEVEL_LABEL[level]}
          </p>
          <p className="sr-only" aria-live="polite">
            {`Mostrando ${monthName(view)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              onViewChange({ y: 2026, m: 5 })
              onSelect(TODAY)
            }}
          >
            Ir a la fecha de referencia
          </Button>
          <IconButton
            label={`Mes anterior: ${canPrev ? monthName(shiftMonth(view, -1)) : 'no disponible'}`}
            icon={ChevronLeft}
            disabled={!canPrev}
            onClick={() => onViewChange(shiftMonth(view, -1))}
          />
          <IconButton
            label={`Mes siguiente: ${canNext ? monthName(shiftMonth(view, 1)) : 'no disponible'}`}
            icon={ChevronRight}
            disabled={!canNext}
            onClick={() => onViewChange(shiftMonth(view, 1))}
          />
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-line">
        <table className="w-full table-fixed border-separate border-spacing-0">
          <caption className="sr-only">
            {`Calendario escolar, ${monthName(view)}, ${LEVEL_LABEL[level]}. Usa las flechas para moverte entre fechas, Inicio y Fin para ir al comienzo o al final de la semana, y Re Pág o Av Pág para cambiar de mes.`}
          </caption>
          <thead>
            <tr>
              {WEEK_ORDER.map((w) => (
                <th
                  key={w}
                  scope="col"
                  abbr={WEEKDAYS[w]}
                  className="border-b border-line-soft bg-mist px-2.5 py-2.5 text-center text-[11px] font-semibold tracking-[0.08em] text-ink-3 uppercase"
                >
                  {WEEKDAYS_SHORT[w]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wi) => (
              <tr key={week[0]}>
                {week.map((date, di) => {
                  const inMonth = isSameMonth(date, view.y, view.m)
                  const cellBorder = cx(wi > 0 && 'border-t', di > 0 && 'border-l', 'border-line-soft')
                  if (!inMonth) {
                    return (
                      <td key={date} className={cx(cellBorder, 'h-[104px] bg-canvas p-0 align-middle')}>
                        <span aria-hidden className="block text-center font-display text-[21px] text-ink-3/60 numerals">
                          {parseISO(date).d}
                        </span>
                      </td>
                    )
                  }
                  const summary = daySummary(ds, sim, date, level)
                  const reason = dayReason(summary)
                  const isSelected = date === selected
                  const isToday = date === TODAY
                  const isPast = date < TODAY
                  const timing = isToday ? 'Fecha de referencia.' : isPast ? 'Fecha pasada.' : 'Fecha futura.'
                  const label = [
                    `${formatLong(date)}.`,
                    `${dayHeadline(summary)}.`,
                    reason ? `${reason}.` : '',
                    timing,
                    isSelected ? 'Fecha seleccionada.' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <td key={date} className={cx(cellBorder, 'h-[104px] p-0 align-middle')}>
                      <button
                        ref={(node) => {
                          if (node) buttons.current.set(date, node)
                          else buttons.current.delete(date)
                        }}
                        type="button"
                        tabIndex={date === tabTarget ? 0 : -1}
                        aria-pressed={isSelected}
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={label}
                        title={reason || undefined}
                        onClick={() => {
                          setFocusDate(date)
                          onSelect(date)
                        }}
                        onKeyDown={(event) => handleKeyDown(event, date)}
                        className={cx(
                          'relative flex h-full min-h-[104px] w-full flex-col items-center justify-center gap-1.5 px-2 py-3 transition-colors',
                          'focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-5px] focus-visible:outline-ink',
                          TONE_BG[summary.tone],
                          isSelected && 'shadow-[inset_0_0_0_2px_var(--color-burgundy)]',
                        )}
                      >
                        <span className={cx(
                          'font-display text-[23px] leading-none font-medium numerals',
                          isSelected ? 'text-burgundy' : 'text-ink',
                          isToday && 'underline decoration-burgundy decoration-2 underline-offset-8',
                        )}>
                          {parseISO(date).d}
                        </span>
                        {reason ? (
                          <span className={cx('line-clamp-2 max-w-full text-center text-[11px] leading-[15px]', summary.tone === 'feriado' ? 'font-medium text-[#805314]' : 'text-ink-2')}>
                            {reason}
                          </span>
                        ) : null}
                        {summary.tone === 'parcial' ? (
                          <span className="text-[10px] leading-3 font-semibold text-ink-2">{summary.detail}</span>
                        ) : null}
                        <span className="absolute top-2 right-2">
                          <DayStatusMark tone={summary.tone} />
                        </span>
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ds.configured ? (
        <ul aria-label="Leyenda del calendario" className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
          <LegendItem swatch="lectivo" mark={<BookOpen className="size-3 text-[#356344]" />} term="Con clases">
            día lectivo
          </LegendItem>
          <LegendItem swatch="feriado" mark={<Flag className="size-3 text-[#8a5a15]" />} term="Feriado">
            descanso nacional
          </LegendItem>
          <LegendItem swatch="no-lectivo" mark={<Minus className="size-3 text-ink-2" />} term="Sin clases">
            fin de semana o suspensión
          </LegendItem>
        </ul>
      ) : null}
    </section>
  )
}
