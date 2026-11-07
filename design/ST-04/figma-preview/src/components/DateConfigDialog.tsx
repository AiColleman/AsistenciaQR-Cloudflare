import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarCheck, CalendarX, Check, TriangleAlert } from 'lucide-react'
import { capitalize, formatLong, type ISODate } from '../lib/dates'
import {
  CONTEXTS,
  LEVEL_LABEL,
  TODAY,
  YEAR_END,
  YEAR_START,
  contextStatus,
  requiresReview,
  scopeLevels,
  type Dataset,
  type Level,
  type LevelScope,
  type Simulation,
} from '../lib/model'
import type { ConfigDateChange, WizardPreset } from './ConfigDialog'
import { Button, CloseButton, describedBy, Field, INPUT_CLASS, Modal, Notice, RadioCards } from './ui'

type Audience = 'colegio' | 'turno'
type ClassStatus = 'lectivo' | 'suspension'
type Phase = 'edit' | 'review' | 'done'

export function DateConfigDialog({
  preset,
  ds,
  sim,
  connection,
  permissionDenied,
  onClose,
  onConfirmDate,
}: {
  preset: WizardPreset
  ds: Dataset
  sim: Simulation
  connection: 'online' | 'offline'
  permissionDenied: boolean
  onClose: (completed: boolean) => void
  onConfirmDate: (change: ConfigDateChange, reviewOnly: boolean) => number | null
}) {
  const initialLevel: Level = preset.date?.levels === 'secundaria' ? 'secundaria' : 'primaria'
  const initialDateIsPast = Boolean(preset.date?.date && preset.date.date < TODAY)
  const [date, setDate] = useState<ISODate>(preset.date?.date ?? '')
  const [audience, setAudience] = useState<Audience>('turno')
  const [level, setLevel] = useState<Level>(initialLevel)
  const [classification, setClassification] = useState<ClassStatus | null>(null)
  const [phase, setPhase] = useState<Phase>('edit')
  const [attempted, setAttempted] = useState(false)
  const [step, setStep] = useState(1)
  const [showPastWarning, setShowPastWarning] = useState(false)
  const warningButton = useRef<HTMLButtonElement>(null)
  const phaseHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    phaseHeading.current?.focus()
  }, [phase, step])

  useEffect(() => {
    if (showPastWarning) warningButton.current?.focus()
  }, [showPastWarning])

  const levels: LevelScope = audience === 'colegio' ? 'ambos' : level
  const audienceLabel = audience === 'colegio' ? 'Todo el colegio' : LEVEL_LABEL[level]
  const validDate = Boolean(date && date >= YEAR_START && date <= YEAR_END)
  const isPastDate = Boolean(date && date < TODAY)
  const dateError = !date ? 'Elige una fecha.' : !validDate ? 'Elige una fecha dentro del año escolar.' : undefined
  const choiceError = !classification ? 'Indica si habrá clases.' : undefined
  const hasConflict = validDate && scopeLevels(levels).some((item) =>
    CONTEXTS.some((context) => contextStatus(ds, sim, date, item, context).kind === 'conflicto'),
  )
  const needsReview = validDate && requiresReview(date)
  const formattedDate = validDate ? capitalize(formatLong(date)) : 'Fecha sin elegir'

  function nextStep() {
    setAttempted(true)
    if (step === 1 && isPastDate) {
      setShowPastWarning(true)
      return
    }
    if ((step === 1 && dateError) || (step === 2 && choiceError)) return
    setAttempted(false)
    if (step === 3) setPhase('review')
    setStep((current) => Math.min(current + 1, 4))
  }

  function previousStep() {
    setAttempted(false)
    setPhase('edit')
    setStep((current) => Math.max(current - 1, 1))
  }

  function confirmChange() {
    if (!classification || !validDate || isPastDate || connection === 'offline' || permissionDenied) return
    onConfirmDate({
      date,
      levels,
      scope: 'ambos',
      classification,
      reason: '',
      audience,
    }, needsReview)
    setPhase('done')
  }

  if (initialDateIsPast) {
    return (
      <Modal variant="center" size="sm" labelledBy="past-date-title" onClose={() => onClose(false)} alert>
        <div className="flex w-full flex-col items-center gap-2.5 px-8 py-9 text-center">
          <span className="date-warning-icon" aria-hidden="true"><TriangleAlert size={30} /></span>
          <h2 id="past-date-title" className="font-display text-[26px] font-semibold text-ink">Esta fecha ya pasó</h2>
          <p className="text-sm leading-relaxed text-ink-2">No se pueden configurar fechas anteriores. Escoge una fecha desde hoy en adelante.</p>
          <button data-autofocus type="button" className="date-warning-button" onClick={() => onClose(false)}>Entendido</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal variant="center" size="lg" className="relative" labelledBy="date-config-title" onClose={() => onClose(phase === 'done')}>
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-7 py-6">
        <div>
          <h2 id="date-config-title" data-autofocus tabIndex={-1} className="font-display text-[28px] leading-tight font-semibold text-ink focus:outline-none">
            Configurar fecha
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            {phase === 'done' ? formattedDate : `Paso ${step} de 4 · ${['Fecha', 'Clases', 'Alcance', 'Revisión'][step - 1]}`}
          </p>
        </div>
        <CloseButton onClick={() => onClose(phase === 'done')} label="Cerrar configuración de fecha" />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        {phase === 'edit' ? (
          <div className="space-y-6">
            <h3 ref={phaseHeading} tabIndex={-1} className="font-display text-[22px] font-semibold text-ink focus:outline-none">
              {step === 1 ? 'Elige la fecha' : step === 2 ? 'Define si habrá clases' : 'Selecciona el alcance'}
            </h3>
            {step === 1 ? <Field id="calendar-date" label="Fecha" required error={attempted ? dateError : undefined} className="max-w-[340px]">
              <input
                id="calendar-date"
                type="date"
                min={YEAR_START}
                max={YEAR_END}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                aria-invalid={attempted && dateError ? true : undefined}
                aria-describedby={describedBy('calendar-date', { error: Boolean(attempted && dateError) })}
                className={INPUT_CLASS}
              />
            </Field> : null}

            {step === 2 ? <RadioCards
              idBase="calendar-class-status"
              name="calendar-class-status"
              legend="¿Habrá clases?"
              columns={2}
              options={[
                { value: 'lectivo', label: 'Sí, habrá clases', description: 'Corresponde registrar la asistencia.', icon: CalendarCheck },
                { value: 'suspension', label: 'No habrá clases', description: 'No corresponde registrar asistencia.', icon: CalendarX },
              ]}
              value={classification}
              onChange={setClassification}
              error={attempted ? choiceError : undefined}
            /> : null}

            {step === 3 ? <RadioCards
              idBase="calendar-audience"
              name="calendar-audience"
              legend="¿A quiénes afecta?"
              columns={2}
              options={[
                { value: 'colegio', label: 'Todo el colegio', description: 'Incluye ambos turnos.' },
                { value: 'turno', label: 'Un turno', description: 'Solo el turno que selecciones.' },
              ]}
              value={audience}
              onChange={setAudience}
            /> : null}

            {step === 3 && audience === 'turno' ? (
              <RadioCards
                idBase="calendar-shift"
                name="calendar-shift"
                legend="Selecciona el turno"
                columns={2}
                options={[
                  { value: 'primaria', label: 'Primaria · Mañana' },
                  { value: 'secundaria', label: 'Secundaria · Tarde' },
                ]}
                value={level}
                onChange={setLevel}
              />
            ) : null}

          </div>
        ) : (
          <div className="space-y-5">
            <h3 ref={phaseHeading} tabIndex={-1} className="font-display text-[22px] font-semibold text-ink focus:outline-none">
              {phase === 'review' ? 'Revisa el cambio' : needsReview ? 'Cambio pendiente de revisión' : 'Resumen del cambio'}
            </h3>
            <dl className="grid grid-cols-[150px_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl bg-mist px-5 py-4 text-sm">
              <dt className="text-ink-2">Fecha</dt><dd className="font-semibold text-ink">{formattedDate}</dd>
              <dt className="text-ink-2">Clases</dt><dd className="font-semibold text-ink">{classification === 'lectivo' ? 'Sí, habrá clases' : 'No habrá clases'}</dd>
              <dt className="text-ink-2">Alcance</dt><dd className="font-semibold text-ink">{audienceLabel}</dd>
            </dl>
            <p className="text-sm leading-relaxed text-ink-2">
              {classification === 'lectivo'
                ? 'En la fecha y el alcance elegidos corresponde registrar el ingreso y la asistencia en aula.'
                : 'En la fecha y el alcance elegidos no corresponde registrar el ingreso ni la asistencia en aula.'}
              {' '}Ambos controles son independientes y no crean registros entre sí.
            </p>
            {hasConflict ? (
              <Notice tone="warn" icon={TriangleAlert} title="Configuración existente">
                Hay configuraciones distintas para esta fecha. Revisa la opción elegida y su alcance.
              </Notice>
            ) : null}
            {needsReview ? (
              <Notice tone="warn" icon={TriangleAlert} title="Necesita revisión">
                Este cambio puede afectar registros existentes y requiere revisar su impacto antes de aplicarlo.
              </Notice>
            ) : null}
            {connection === 'offline' ? <Notice tone="warn" title="Sin conexión">Recupera la conexión antes de continuar.</Notice> : null}
            {permissionDenied ? <Notice tone="warn" title="Sin permiso para modificar">Comunícate con la administración del colegio.</Notice> : null}
          </div>
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-mist px-7 py-4">
        {phase !== 'done' ? <Button variant="quiet" onClick={() => onClose(false)}>Cancelar</Button> : null}
        {phase !== 'done' && step > 1 ? <Button variant="secondary" icon={ArrowLeft} onClick={previousStep}>Atrás</Button> : null}
        {phase === 'edit' ? (
          <Button variant="primary" iconRight={ArrowRight} onClick={nextStep}>{step === 3 ? 'Revisar cambio' : 'Continuar'}</Button>
        ) : phase === 'review' ? (
          <Button variant="primary" icon={Check} onClick={confirmChange} disabled={connection === 'offline' || permissionDenied}>
            Confirmar
          </Button>
        ) : (
          <Button variant="primary" onClick={() => onClose(true)}>Volver al calendario</Button>
        )}
      </footer>
      {showPastWarning ? (
        <div className="date-warning-overlay" role="alertdialog" aria-modal="true" aria-labelledby="past-date-title" aria-describedby="past-date-description"
          onKeyDown={(event) => {
            if (event.key === 'Escape') { event.stopPropagation(); setShowPastWarning(false) }
            if (event.key === 'Tab') event.preventDefault()
          }}>
          <div className="date-warning-card">
            <span className="date-warning-icon" aria-hidden="true"><TriangleAlert size={30} /></span>
            <h3 id="past-date-title" className="font-display text-[26px] font-semibold text-ink">Esta fecha ya pasó</h3>
            <p id="past-date-description" className="text-sm leading-relaxed text-ink-2">No se pueden configurar fechas anteriores. Escoge una fecha desde hoy en adelante.</p>
            <button ref={warningButton} type="button" className="date-warning-button" onClick={() => { setShowPastWarning(false); document.getElementById('calendar-date')?.focus() }}>
              Elegir otra fecha
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
