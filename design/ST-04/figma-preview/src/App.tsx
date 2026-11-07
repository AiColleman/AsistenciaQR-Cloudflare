import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CalendarCog,
  CircleDashed,
  Clock,
  FlaskConical,
  History,
  Lock,
  LockKeyhole,
  LogIn,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from 'lucide-react'
import { Calendar, type MonthView } from './components/Calendar'
import { ConfigDialog, type ConfigDateChange, type ScheduleDraft, type WizardPreset, type WizardStep } from './components/ConfigDialog'
import { DateConfigDialog } from './components/DateConfigDialog'
import { SuccessFeedback } from './components/SuccessFeedback'
import { DateDetail } from './components/DateDetail'
import { HistoryDrawer } from './components/HistoryDrawer'
import { PageHeader } from './components/PageHeader'
import { ReviewControl, type ReviewStateId } from './components/ReviewControl'
import { SchedulesSection } from './components/Sections'
import { Sidebar, TopBar } from './components/Shell'
import { LoadingState, ServerErrorState, SessionExpiredDialog, Toast } from './components/States'
import { Button, Notice } from './components/ui'
import { addDays, formatShort, parseISO, type ISODate } from './lib/dates'
import {
  ACCOUNT,
  CONTEXTS,
  daySummary,
  DEFAULT_DATE,
  DEMO_DATASET,
  describeChange,
  EMPTY_DATASET,
  EMPTY_SIMULATION,
  LEVEL_LABEL,
  nextVersionNumber,
  overlaysFromChange,
  SCOPE_LABEL,
  TODAY,
  type DateChange,
  type Level,
  type SimOverlay,
  type Simulation,
  type TimeWindow,
  type Version,
} from './lib/model'

type DataMode = 'disponible' | 'cargando' | 'sin-config' | 'servidor'
type SessionState = 'ok' | 'expired' | 'dismissed'

/** Cambio de ejemplo usado por los estados de revisión de confirmación. */
const SAMPLE_CHANGE: DateChange = {
  date: '2026-05-15',
  levels: 'primaria',
  scope: 'aula',
  classification: 'suspension',
  reason: 'Actividad de integración institucional (ejemplo)',
}

const EXTERNAL_VERSION: Version = {
  number: 5,
  createdOn: TODAY,
  effectiveFrom: '2026-06-03',
  author: 'Otra cuenta · Administración',
  title: 'Puerta sin registro para Secundaria el 3 de junio',
  changes: [
    'Ingreso sin registro el 3 de junio para secundaria por mantenimiento. El aula registra con normalidad.',
    'Registrada por otra cuenta mientras se revisaba otro cambio.',
  ],
  simulated: true,
  external: true,
}

const EXTERNAL_OVERLAY: SimOverlay = {
  date: '2026-06-03',
  level: 'secundaria',
  context: 'puerta',
  classification: 'suspension',
  reason: 'Mantenimiento del acceso',
  version: 5,
}

function withDateChange(sim: Simulation, change: ConfigDateChange, version: number): Simulation {
  const end = change.endDate || change.date
  const dateText = end === change.date ? formatShort(change.date) : `del ${formatShort(change.date)} al ${formatShort(end)}`
  const text = describeChange(change, dateText)
  const overlays: SimOverlay[] = []
  for (let date = change.date; date <= end; date = addDays(date, 1)) {
    overlays.push(...overlaysFromChange({ ...change, date }, version))
  }
  const affected = new Set(overlays.map((entry) => `${entry.date}|${entry.level}|${entry.context}`))
  return {
    ...sim,
    overlays: [...sim.overlays.filter((entry) => !affected.has(`${entry.date}|${entry.level}|${entry.context}`)), ...overlays],
    versions: [
      ...sim.versions,
      {
        number: version,
        createdOn: TODAY,
        effectiveFrom: change.date,
        author: ACCOUNT,
        title: text,
        changes: [`${text}.`, ...(change.reason.trim() ? [`Motivo: ${change.reason}`] : [])],
        simulated: true,
      },
    ],
  }
}

function withSchedule(sim: Simulation, draft: ScheduleDraft, version: number): Simulation {
  const puerta: TimeWindow = { apertura: draft.puerta.apertura, tardanza: draft.puerta.tardanza, cierre: draft.puerta.cierre }
  const changes: string[] = []
  changes.push(`Puerta: apertura ${puerta.apertura}, tardanza desde ${puerta.tardanza}, cierre ${puerta.cierre}.`)
  if (draft.reason.trim()) changes.push(`Motivo: ${draft.reason.trim()}`)
  return {
    ...sim,
    schedules: [...sim.schedules, { level: draft.level, effectiveFrom: draft.effectiveFrom, version, puerta }],
    versions: [
      ...sim.versions,
      {
        number: version,
        createdOn: TODAY,
        effectiveFrom: draft.effectiveFrom,
        author: ACCOUNT,
        title: `Horarios de ${SCOPE_LABEL[draft.contexts].toLowerCase()} · ${LEVEL_LABEL[draft.level]}`,
        changes,
        simulated: true,
      },
    ],
  }
}

export default function App() {
  const [review, setReview] = useState<ReviewStateId>('disponible')
  const [dataMode, setDataMode] = useState<DataMode>('disponible')
  const [connection, setConnection] = useState<'online' | 'offline'>('online')
  const [session, setSession] = useState<SessionState>('ok')
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [level, setLevel] = useState<Level>('primaria')
  const [view, setView] = useState<MonthView>({ y: 2026, m: 5 })
  const [selected, setSelected] = useState<ISODate>(DEFAULT_DATE)
  const [dialog, setDialog] = useState<{ key: number; preset: WizardPreset } | null>(null)
  const [drawer, setDrawer] = useState<{ kind: 'versiones'; key: number; highlight?: number | null } | null>(
    null,
  )
  const [sim, setSim] = useState<Simulation>(EMPTY_SIMULATION)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const dismissToast = useCallback(() => setToast(null), [])
  const [success, setSuccess] = useState<{ id: number; message: string } | null>(null)
  const dismissSuccess = useCallback(() => setSuccess(null), [])
  const [retrying, setRetrying] = useState(false)
  const keyRef = useRef(0)
  const timers = useRef<number[]>([])

  const ds = dataMode === 'sin-config' ? EMPTY_DATASET : DEMO_DATASET
  const busy = dataMode === 'cargando' || dataMode === 'servidor'

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])

  const nextKey = () => ++keyRef.current
  const showToast = (text: string) => setToast({ id: nextKey(), text })
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  function goTo(date: ISODate) {
    const p = parseISO(date)
    setSelected(date)
    setView({ y: p.y, m: p.m })
  }

  function openDialog(preset: WizardPreset) {
    setDialog({ key: nextKey(), preset })
  }

  function closeDialog(completed: boolean) {
    setDialog(null)
    if (!completed)
      showToast('Se canceló la configuración. No se aplicó ningún cambio; se conservaron la fecha y el nivel elegidos.')
  }

  /** Las acciones que dependen del servidor piden volver a iniciar sesión si venció. */
  function guarded(action: () => void) {
    return () => {
      if (session !== 'ok') {
        setSession('expired')
        return
      }
      action()
    }
  }

  function openDateWizard(step: WizardStep = 1, extra?: Partial<WizardPreset>) {
    const summary = daySummary(ds, sim, selected, level)
    const conflictContext = CONTEXTS.find((c) => summary[c].kind === 'conflicto')
    openDialog({
      mode: 'fecha',
      step,
      date: { date: selected, levels: level, scope: conflictContext ?? 'ambos' },
      ...extra,
    })
  }

  function openScheduleWizard() {
    openDialog({ mode: 'horarios', step: 1, schedule: { level } })
  }

  function openHistory(closeWizard: boolean) {
    if (closeWizard) setDialog(null)
    const latest = [...sim.versions].sort((a, b) => b.number - a.number)[0]
    setDrawer({ kind: 'versiones', key: nextKey(), highlight: closeWizard ? latest?.number : null })
  }

  function applyReview(id: ReviewStateId) {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
    setReview(id)
    setDialog(null)
    setDrawer(null)
    setToast(null)
    setSuccess(null)
    setRetrying(false)
    setDataMode('disponible')
    setConnection('online')
    setSession('ok')
    setPermissionDenied(false)
    setSim(EMPTY_SIMULATION)
    setLevel('primaria')
    goTo(DEFAULT_DATE)

    const sampleDraft = {
      date: SAMPLE_CHANGE.date,
      levels: SAMPLE_CHANGE.levels,
      scope: SAMPLE_CHANGE.scope,
      classification: SAMPLE_CHANGE.classification,
    }

    switch (id) {
      case 'cargando':
        setDataMode('cargando')
        break
      case 'sin-config':
        setDataMode('sin-config')
        break
      case 'servidor':
        setDataMode('servidor')
        break
      case 'sin-conexion':
        setConnection('offline')
        break
      case 'sesion-vencida':
        setSession('expired')
        break
      case 'ambito-puerta':
        goTo('2026-05-27')
        break
      case 'ambito-aula':
        goTo('2026-05-22')
        break
      case 'ambito-ambos':
        goTo('2026-05-29')
        break
      case 'conflicto-excepciones':
        goTo('2026-05-22')
        openDialog({
          mode: 'fecha',
          step: 2,
          date: { date: '2026-05-22', levels: 'primaria', scope: 'aula', classification: 'lectivo' },
          showErrors: true,
        })
        break
      case 'horario-invalido':
        openDialog({
          mode: 'horarios',
          step: 2,
          testValues: true,
          schedule: {
            level: 'primaria',
            effectiveFrom: '2026-06-01',
            contexts: 'puerta',
            puerta: { apertura: '10:30', tardanza: '', cierre: '10:00' },
          },
          touched: ['s-puerta-apertura', 's-puerta-cierre'],
        })
        break
      case 'error-campo':
        goTo(SAMPLE_CHANGE.date)
        openDialog({ mode: 'fecha', step: 4, date: { ...sampleDraft, reason: '', reviewed: false }, showErrors: true })
        break
      case 'retroactiva':
        goTo('2026-05-11')
        openDialog({
          mode: 'fecha',
          step: 3,
          date: { date: '2026-05-11', levels: 'primaria', scope: 'ambos', classification: 'suspension' },
        })
        break
      case 'controles-existentes':
        goTo('2026-05-20')
        openDialog({
          mode: 'fecha',
          step: 3,
          date: { date: '2026-05-20', endDate: '2026-05-20', levels: 'primaria', scope: 'ambos', classification: 'suspension' },
        })
        break
      case 'permiso':
        setPermissionDenied(true)
        goTo(SAMPLE_CHANGE.date)
        openDialog({
          mode: 'fecha',
          step: 4,
          date: { ...sampleDraft, reason: SAMPLE_CHANGE.reason, reviewed: true },
          outcome: 'permiso',
        })
        break
      case 'conflicto-version':
        goTo(SAMPLE_CHANGE.date)
        setSim({ ...EMPTY_SIMULATION, overlays: [EXTERNAL_OVERLAY], versions: [EXTERNAL_VERSION] })
        openDialog({
          mode: 'fecha',
          step: 4,
          date: { ...sampleDraft, reason: SAMPLE_CHANGE.reason, reviewed: true },
          outcome: 'conflicto-version',
          forced: 'conflicto-version',
        })
        break
      case 'confirmacion': {
        const resultVersion = nextVersionNumber(DEMO_DATASET, EMPTY_SIMULATION)
        goTo(SAMPLE_CHANGE.date)
        setSim(withDateChange(EMPTY_SIMULATION, SAMPLE_CHANGE, resultVersion))
        openDialog({
          mode: 'fecha',
          step: 5,
          date: { ...sampleDraft, reason: SAMPLE_CHANGE.reason, reviewed: true },
          resultVersion,
        })
        break
      }
      default:
        break
    }
  }

  function confirmDate(change: ConfigDateChange, reviewOnly: boolean) {
    goTo(change.date)
    if (change.levels !== 'ambos') setLevel(change.levels)
    if (reviewOnly) return null
    const number = nextVersionNumber(ds, sim)
    setSim((s) => withDateChange(s, change, number))
    setSuccess({ id: nextKey(), message: 'Fecha configurada con éxito' })
    return number
  }

  function confirmSchedule(draft: ScheduleDraft) {
    const number = nextVersionNumber(ds, sim)
    setSim((s) => withSchedule(s, draft, number))
    setSuccess({ id: nextKey(), message: 'Horario de ingreso configurado con éxito' })
    return number
  }

  function retryLoad() {
    setRetrying(true)
    later(() => {
      setRetrying(false)
      setDataMode('cargando')
      later(() => {
        setDataMode('disponible')
        setReview('disponible')
      }, 900)
    }, 700)
  }

  function reconnect() {
    setConnection('online')
    setReview('disponible')
    showToast('No se pudo comprobar la conexión.')
  }

  function login() {
    setSession('ok')
    setReview('disponible')
    showToast('El inicio de sesión no está disponible.')
  }


  return (
    <div className="flex min-h-dvh">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-burgundy focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <Sidebar onDemoNavigate={(label) => showToast(`La sección «${label}» no está disponible.`)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <PageHeader
          level={level}
          onLevelChange={setLevel}
          busy={busy}
          onConfigure={guarded(() => openDateWizard(1))}
          onOpenHistory={guarded(() => openHistory(false))}
        />
        <main id="contenido" tabIndex={-1} className="flex-1 px-10 pt-6 pb-24 focus:outline-none">
          <div className="space-y-6">
            {dataMode === 'sin-config' ? (
              <Notice
                tone="info"
                icon={CircleDashed}
                title="Sin configuración para el año escolar"
                actions={
                  <>
                    <Button size="sm" variant="secondary" icon={CalendarCog} onClick={guarded(() => openDateWizard(1))}>
                      Configurar una fecha
                    </Button>
                    <Button size="sm" variant="secondary" icon={Clock} onClick={guarded(openScheduleWizard)}>
                      Configurar horarios
                    </Button>
                  </>
                }
              >
                Aún no hay días lectivos, feriados, suspensiones, horarios ni modalidad de puntualidad registrados. Hasta
                configurarlos, la asistencia no se puede clasificar por fecha. Esto no indica que no haya asistencia: indica
                que falta la configuración.
              </Notice>
            ) : null}
            {connection === 'offline' ? (
              <Notice
                tone="warn"
                icon={WifiOff}
                title="Sin conexión"
                actions={
                  <Button size="sm" variant="secondary" icon={RefreshCw} onClick={reconnect}>
                    Reintentar conexión
                  </Button>
                }
              >
                Puedes consultar la información cargada y preparar un cambio, pero no confirmarlo hasta recuperar la conexión.
                Lo que ves podría no estar actualizado.
              </Notice>
            ) : null}
            {permissionDenied ? (
              <Notice tone="neutral" icon={Lock} title="Solo consulta: esta cuenta no puede modificar la configuración">
                El servidor indicó que esta cuenta no tiene permiso para modificar horarios ni calendario. Puedes revisar la
                configuración y el historial. Para solicitar el permiso, comunícate con la dirección del
                colegio.
              </Notice>
            ) : null}
            {session === 'dismissed' ? (
              <Notice
                tone="warn"
                icon={LockKeyhole}
                title="Sesión vencida"
                actions={
                  <Button size="sm" variant="primary" icon={LogIn} onClick={login}>
                    Volver a iniciar sesión
                  </Button>
                }
              >
                Para seguir trabajando, vuelve a iniciar sesión. Los cambios que no confirmaste no se guardaron.
              </Notice>
            ) : null}

            {dataMode === 'cargando' ? <LoadingState /> : null}
            {dataMode === 'servidor' ? <ServerErrorState onRetry={retryLoad} retrying={retrying} /> : null}
            {!busy ? (
              <>
                <div className="grid grid-cols-[minmax(560px,1fr)_minmax(340px,400px)] items-start gap-6">
                  <div className="min-w-0 rounded-2xl border border-line bg-white p-7">
                    <Calendar
                      ds={ds}
                      sim={sim}
                      level={level}
                      view={view}
                      onViewChange={setView}
                      selected={selected}
                      onSelect={goTo}
                    />
                  </div>
                  <div className="min-w-0 rounded-2xl border border-line bg-white p-6">
                    <DateDetail
                      ds={ds}
                      sim={sim}
                      level={level}
                      date={selected}
                      onConfigure={guarded(() => openDateWizard(1))}
                      onResolve={guarded(() => openDateWizard(2))}
                      onConfigureSchedule={guarded(() => openDialog({ mode: 'horarios', step: 1, schedule: { level, effectiveFrom: selected } }))}
                      onSelectDate={goTo}
                    />
                  </div>
                </div>
                <SchedulesSection ds={ds} sim={sim} onConfigure={(shiftLevel) => guarded(() => openDialog({ mode: 'horarios', step: 1, schedule: { level: shiftLevel, effectiveFrom: TODAY } }))()} />
              </>
            ) : null}
          </div>
        </main>
      </div>


      {dialog ? (
        dialog.preset.mode === 'fecha' ? <DateConfigDialog
          key={dialog.key}
          preset={dialog.preset}
          ds={ds}
          sim={sim}
          connection={connection}
          permissionDenied={permissionDenied}
          onClose={closeDialog}
          onConfirmDate={confirmDate}
        /> : <ConfigDialog
          key={dialog.key}
          preset={dialog.preset}
          ds={ds}
          sim={sim}
          connection={connection}
          permissionDenied={permissionDenied}
          onClose={closeDialog}
          onConfirmDate={confirmDate}
          onConfirmSchedule={confirmSchedule}
          onOpenHistory={openHistory}
          onPermissionDenied={() => setPermissionDenied(true)}
        />
      ) : null}
      {drawer?.kind === 'versiones' ? (
        <HistoryDrawer key={drawer.key} ds={ds} sim={sim} highlight={drawer.highlight} onClose={() => setDrawer(null)} />
      ) : null}
      {session === 'expired' ? <SessionExpiredDialog onLogin={login} onClose={() => setSession('dismissed')} /> : null}
      {toast ? <Toast key={toast.id} text={toast.text} onDismiss={dismissToast} /> : null}
      {success ? <SuccessFeedback key={success.id} message={success.message} onDismiss={dismissSuccess} /> : null}
    </div>
  )
}
