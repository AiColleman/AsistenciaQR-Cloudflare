import { CalendarClock, Clock, History } from 'lucide-react'
import { capitalize, formatLong, formatShort } from '../lib/dates'
import {
  currentVersion,
  isWindowUnset,
  LEVEL_LABEL,
  scheduleAt,
  TODAY,
  type Dataset,
  type Level,
  type Simulation,
} from '../lib/model'
import { Button, SectionTitle, Tag } from './ui'

function CurrentShiftSchedule({
  ds,
  sim,
  level,
  onConfigure,
}: {
  ds: Dataset
  sim: Simulation
  level: Level
  onConfigure: () => void
}) {
  const current = scheduleAt(ds, sim, level, TODAY).puerta
  const unset = isWindowUnset(current)
  const active = sim.schedules
    .filter((item) => item.level === level && item.puerta && item.effectiveFrom <= TODAY)
    .sort((a, b) => b.version - a.version)[0]
  const upcoming = sim.schedules
    .filter((item) => item.level === level && item.puerta && item.effectiveFrom > TODAY)
    .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || b.version - a.version)[0]
  const hours = [
    { label: 'Apertura', value: current.apertura },
    { label: 'Tardanza desde', value: current.tardanza },
    { label: 'Cierre', value: current.cierre },
  ]

  return (
    <section aria-labelledby={`current-schedule-${level}`} className="min-w-0 px-6 first:pl-0 last:pr-0">
      <div className="flex items-center justify-between gap-3">
        <h3 id={`current-schedule-${level}`} className="text-[15px] font-semibold text-ink">{LEVEL_LABEL[level]}</h3>
        <Button variant="secondary" size="sm" icon={Clock} onClick={onConfigure}>{unset ? 'Configurar' : 'Cambiar horario'}</Button>
      </div>
      {unset ? (
        <p className="mt-5 flex items-center gap-2 text-sm text-ink-2">
          <Clock className="size-4 shrink-0 text-ink-3" aria-hidden /> Sin horario configurado
        </p>
      ) : (
        <dl className="mt-5 grid grid-cols-3 gap-4">
          {hours.map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-ink-2">{item.label}</dt>
              <dd className="mt-1.5 text-[23px] font-medium text-ink numerals">{item.value || '—:—'}</dd>
            </div>
          ))}
        </dl>
      )}
      {active && !unset ? <p className="mt-3 text-xs text-ink-2">Vigente desde {formatShort(active.effectiveFrom)}</p> : null}
      {upcoming ? (
        <p className="mt-4 flex items-center gap-2 text-xs text-burgundy">
          <CalendarClock className="size-3.5 shrink-0" aria-hidden /> Cambio programado desde {formatShort(upcoming.effectiveFrom)}
        </p>
      ) : null}
    </section>
  )
}

export function SchedulesSection({
  ds,
  sim,
  onConfigure,
}: {
  ds: Dataset
  sim: Simulation
  onConfigure: (level: Level) => void
}) {
  return (
    <section aria-labelledby="schedules-title" className="rounded-2xl border border-line bg-white px-7 py-6">
      <div className="flex items-baseline justify-between gap-4">
        <SectionTitle id="schedules-title">Horarios vigentes de ingreso</SectionTitle>
        <p className="text-xs text-ink-2">Al {formatShort(TODAY)}</p>
      </div>
      <div className="mt-5 grid grid-cols-2 divide-x divide-line-soft border-t border-line-soft pt-5">
        {(['primaria', 'secundaria'] as const).map((shiftLevel) => (
          <CurrentShiftSchedule key={shiftLevel} ds={ds} sim={sim} level={shiftLevel} onConfigure={() => onConfigure(shiftLevel)} />
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Versión vigente (resumen)                                           */
/* ------------------------------------------------------------------ */

export function VersionSummary({
  ds,
  sim,
  onOpenHistory,
}: {
  ds: Dataset
  sim: Simulation
  onOpenHistory: () => void
}) {
  const version = currentVersion(ds)
  const scheduled = [...sim.versions].sort((a, b) => b.number - a.number)
  return (
    <section aria-labelledby="version-title" className="flex min-w-0 flex-col px-8 py-7">
      <SectionTitle id="version-title">Versión vigente</SectionTitle>
      {version ? (
        <>
          <div className="mt-4 flex items-baseline gap-3">
            <p className="font-display text-[44px] leading-none font-semibold text-burgundy numerals">v{version.number}</p>
            <Tag tone="outline">Ejemplo</Tag>
          </div>
          <p className="mt-3 text-[15px] leading-snug font-medium text-ink">{version.title}</p>
          <dl className="mt-4 space-y-2 text-[13px]">
            <div className="flex gap-2">
              <dt className="w-[92px] shrink-0 text-ink-2">Rige desde</dt>
              <dd className="text-ink">{capitalize(formatLong(version.effectiveFrom))}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[92px] shrink-0 text-ink-2">Registrada</dt>
              <dd className="text-ink">
                {formatShort(version.createdOn)} · {version.author}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-line px-4 py-3 text-[13px] text-ink-2">
          Sin versiones todavía. La primera versión se crea al confirmar la configuración inicial.
        </p>
      )}
      {scheduled.length ? (
        <ul className="mt-4 space-y-2">
          {scheduled.map((v) => (
            <li
              key={v.number}
              className="flex items-start gap-2 rounded-lg border border-dashed border-burgundy/45 px-3 py-2.5 text-[13px]"
            >
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden />
              <span>
                <span className="font-semibold text-ink">{`Versión ${v.number}`}</span>
                <span className="text-ink-2">
                  {v.external
                    ? ` · registrada por otra cuenta de ejemplo · rige desde ${formatShort(v.effectiveFrom)}`
                    : ` · programada desde ${formatShort(v.effectiveFrom)} · simulada, no guardada`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-xs leading-relaxed text-ink-2">
        Las jornadas ya registradas conservan la versión con la que se clasificaron. Una versión nueva no las recalcula.
      </p>
      <div className="mt-auto pt-5">
        <Button variant="secondary" icon={History} onClick={onOpenHistory} disabled={!version && !scheduled.length}>
          Ver historial de versiones
        </Button>
      </div>
    </section>
  )
}
