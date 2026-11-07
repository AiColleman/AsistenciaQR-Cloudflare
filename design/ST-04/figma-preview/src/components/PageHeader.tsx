import { CalendarCog, History } from 'lucide-react'
import type { Level } from '../lib/model'
import { Button, Segmented } from './ui'

export function PageHeader({
  level,
  onLevelChange,
  busy,
  onConfigure,
  onOpenHistory,
}: {
  level: Level
  onLevelChange: (level: Level) => void
  busy: boolean
  onConfigure: () => void
  onOpenHistory: () => void
}) {
  return (
    <div className="border-b border-line bg-ivory px-10 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
        <h1 className="font-display text-[42px] leading-[1.04] font-semibold tracking-[-0.015em] text-ink">
          Horarios y calendario
        </h1>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="quiet" icon={History} onClick={onOpenHistory} disabled={busy}>
            Historial de versiones
          </Button>
          <Button variant="primary" icon={CalendarCog} onClick={onConfigure} disabled={busy} className="ml-1.5">
            Configurar fecha
          </Button>
        </div>
      </div>
      <p className="mt-3 max-w-[780px] text-[15px] leading-relaxed text-ink-2">
        Organiza los días de clases y los horarios de ingreso al colegio y asistencia en aula.
      </p>

      <div className="mt-7 flex items-stretch border-t border-line">
        <div className="shrink-0 py-3.5 pr-8">
          <p className="text-xs font-medium text-ink-2">Año escolar</p>
          <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-ink">
            2026
          </p>
        </div>
        <div className="shrink-0 border-l border-line px-8 py-3">
          <Segmented
            name="nivel-turno"
            label="Nivel y turno"
            options={[
              { value: 'primaria', label: 'Primaria · Mañana' },
              { value: 'secundaria', label: 'Secundaria · Tarde' },
            ]}
            value={level}
            onChange={onLevelChange}
          />
        </div>
      </div>
    </div>
  )
}
