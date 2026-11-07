import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { addDays, formatLong, formatRange, formatShort, type ISODate } from '../lib/dates'
import { currentVersion, TODAY, type Dataset, type Simulation, type Version } from '../lib/model'
import { CloseButton, cx, Eyebrow, Modal, Tag } from './ui'

function recordsRange(version: Version, ds: Dataset): [ISODate, ISODate] | null {
  if (version.simulated || version.effectiveFrom > TODAY) return null
  const later = ds.versions
    .filter((v) => v.effectiveFrom > version.effectiveFrom)
    .map((v) => v.effectiveFrom)
    .sort()[0]
  const end = later ? addDays(later, -1) : TODAY
  return [version.effectiveFrom, end > TODAY ? TODAY : end]
}

export function HistoryDrawer({
  ds,
  sim,
  highlight,
  onClose,
}: {
  ds: Dataset
  sim: Simulation
  highlight?: number | null
  onClose: () => void
}) {
  const versions = [...sim.versions, ...ds.versions].sort((a, b) => b.number - a.number)
  const current = currentVersion(ds)
  const [open, setOpen] = useState<Set<number>>(() => new Set([highlight ?? current?.number ?? -1]))

  function toggle(n: number) {
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(n)) next.delete(n)
      else next.add(n)
      return next
    })
  }

  return (
    <Modal variant="sheet" labelledBy="history-title" describedBy="history-desc" onClose={onClose} closeOnBackdrop>
      <header className="shrink-0 border-b border-line px-7 pt-6 pb-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="history-title"
              data-autofocus
              tabIndex={-1}
              className="mt-1.5 font-display text-[26px] leading-tight font-semibold focus:outline-none"
            >
              Historial de versiones
            </h2>
            <p id="history-desc" className="mt-1 max-w-[500px] text-sm leading-relaxed text-ink-2">
              Cada versión rige desde su fecha de vigencia. Las jornadas ya registradas conservan la versión con la que se
              clasificaron: una versión nueva no las recalcula.
            </p>
          </div>
          <CloseButton onClick={onClose} label="Cerrar historial de versiones" />
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        {versions.length ? (
          <ol className="relative space-y-0" aria-label="Versiones, de la más reciente a la más antigua">
            {versions.map((version, index) => {
              const isCurrent = current?.number === version.number
              const scheduled = version.effectiveFrom > TODAY
              const range = recordsRange(version, ds)
              const expanded = open.has(version.number)
              const panelId = `version-${version.number}-detail`
              return (
                <li key={version.number} className="relative pb-6 pl-9">
                  {index < versions.length - 1 ? (
                    <span aria-hidden className="absolute top-6 bottom-0 left-[11px] w-px bg-line" />
                  ) : null}
                  <span
                    aria-hidden
                    className={cx(
                      'absolute top-1 left-0 grid size-6 place-items-center rounded-full border-2',
                      isCurrent && 'border-burgundy bg-burgundy',
                      version.simulated && 'border-dashed border-burgundy bg-white',
                      !isCurrent && !version.simulated && 'border-line bg-white',
                    )}
                  >
                    {isCurrent ? <span className="size-2 rounded-full bg-white" /> : null}
                  </span>
                  <div
                    className={cx(
                      'rounded-xl px-4 py-3.5',
                      highlight === version.number ? 'bg-peach-faint ring-1 ring-peach' : 'hover:bg-mist',
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-semibold text-ink">Versión {version.number}</h3>
                          {isCurrent ? <Tag tone="solid" size="sm">Vigente</Tag> : null}
                          {scheduled && !version.external ? <Tag tone="burgundy" size="sm">Programada</Tag> : null}
                          {version.external ? (
                            <Tag tone="warn" size="sm">
                              Otra cuenta
                            </Tag>
                          ) : null}
                          {!isCurrent && !scheduled ? <Tag tone="neutral" size="sm">Anterior</Tag> : null}
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-ink">{version.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-ink-2">
                          Rige desde el {formatLong(version.effectiveFrom)} · registrada el {formatShort(version.createdOn)}{' '}
                          por {version.author}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        onClick={() => toggle(version.number)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px] font-medium text-burgundy hover:bg-peach-faint"
                      >
                        {expanded ? 'Ocultar detalle' : 'Ver detalle'}
                        <span className="sr-only">{` de la versión ${version.number}`}</span>
                        <ChevronDown className={cx('size-4 transition-transform', expanded && 'rotate-180')} aria-hidden />
                      </button>
                    </div>
                    {expanded ? (
                      <div id={panelId} className="mt-3 border-t border-line-soft pt-3">
                        <p className="text-xs font-semibold text-ink">Cambios de esta versión</p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-ink">
                          {version.changes.map((change) => (
                            <li key={change}>{change}</li>
                          ))}
                        </ul>
                        <p className="mt-3 text-xs leading-relaxed text-ink-2">
                          {range
                            ? `Jornadas clasificadas con esta versión: ${formatRange(range[0], range[1])}. Se conservan sin recalcular.`
                            : version.effectiveFrom > TODAY
                              ? `Aún no rige: se aplicará a jornadas desde el ${formatLong(version.effectiveFrom)}.`
                              : version.simulated
                                ? 'No se aplicó a jornadas registradas.'
                                : 'No se aplicó a jornadas registradas.'}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed border-line px-4 py-4 text-sm text-ink-2">
            Aún no hay versiones. La primera se crea al confirmar la configuración inicial del año escolar.
          </p>
        )}
      </div>
    </Modal>
  )
}
