import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, FlaskConical, Lock, Plus, ShieldCheck, TriangleAlert, WifiOff } from 'lucide-react'
import { capitalize, formatCompact, formatLong, formatShort, parseISO, MONTHS_SHORT, type ISODate } from '../lib/dates'
import {
  ACCOUNT,
  CONTEXT_LABEL,
  CONTEXTS,
  contextStatus,
  DEMO_BENEFICIARIES,
  FIRST_FUTURE_DATE,
  LEVEL_LABEL,
  SCOPE_LABEL,
  scopeContexts,
  statusShort,
  TODAY,
  YEAR_END,
  type Dataset,
  type Exemption,
  type Level,
  type Scope,
  type Simulation,
} from '../lib/model'
import { CONTEXT_ICON, SCOPE_ICON, ScopeTag } from './domain'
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
  Segmented,
  Tag,
} from './ui'

type View = 'lista' | 'nueva' | 'vista-previa' | 'resultado'

interface Draft {
  beneficiary: string
  scope: Scope
  date: ISODate
  reason: string
  confirmed: boolean
}

const CONCEPTS = [
  {
    title: 'Exención previa',
    text: 'Se autoriza antes de la jornada y solo para el contexto indicado: puerta, aula o ambos. En ese contexto no se espera el registro de esa persona o grupo.',
  },
  {
    title: 'Justificación',
    text: 'Se registra después de la jornada y conserva el estado original: una ausencia justificada sigue siendo ausencia y una tardanza justificada no se convierte en puntualidad.',
  },
  {
    title: 'Suspensión',
    text: 'Decisión institucional para una fecha y un ámbito. Nadie registra en ese ámbito y no suma faltas. Se configura en el calendario, no aquí.',
  },
]

function validate(view: View, d: Draft) {
  const e: Record<string, string> = {}
  if (view === 'nueva') {
    if (!d.beneficiary) e['x-beneficiary'] = 'Elige un estudiante o grupo de ejemplo.'
    if (!d.date) e['x-date'] = 'Elige la fecha de la jornada.'
    else if (d.date <= TODAY)
      e['x-date'] =
        'Una exención se registra antes de la jornada. Para hoy o una fecha pasada corresponde una justificación, que conserva el estado original.'
    else if (d.date > YEAR_END) e['x-date'] = 'Elige una fecha dentro del año escolar de ejemplo.'
    const reason = d.reason.trim()
    if (!reason) e['x-reason'] = 'Escribe el motivo de la autorización. Se conserva en el historial.'
    else if (reason.length < 8) e['x-reason'] = 'Describe el motivo con un poco más de detalle (al menos 8 caracteres).'
  }
  if (view === 'vista-previa' && !d.confirmed)
    e['x-confirmed'] = 'Marca la casilla para confirmar que la autorización es previa y corresponde al contexto indicado.'
  return e
}

function DateBadge({ date }: { date: ISODate }) {
  const { d, m } = parseISO(date)
  return (
    <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-line bg-white py-1.5" aria-hidden>
      <span className="font-display text-xl leading-none font-semibold text-ink numerals">{d}</span>
      <span className="mt-1 text-[10px] font-semibold tracking-[0.08em] text-ink-3 uppercase">{MONTHS_SHORT[m - 1]}</span>
    </span>
  )
}

export function ExemptionsDrawer({
  ds,
  sim,
  initialLevel,
  connection,
  permissionDenied,
  onClose,
  onConfirm,
  onPermissionDenied,
}: {
  ds: Dataset
  sim: Simulation
  initialLevel: Level
  connection: 'online' | 'offline'
  permissionDenied: boolean
  onClose: () => void
  onConfirm: (exemption: Exemption) => void
  onPermissionDenied: () => void
}) {
  const [view, setView] = useState<View>('lista')
  const [level, setLevel] = useState<Level>(initialLevel)
  const [filter, setFilter] = useState<'todos' | 'puerta' | 'aula'>('todos')
  const [draft, setDraft] = useState<Draft>({ beneficiary: '', scope: 'aula', date: '', reason: '', confirmed: false })
  const [attempted, setAttempted] = useState<Partial<Record<View, boolean>>>({})
  const [touched, setTouched] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<'sin-conexion' | 'permiso' | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const firstRender = useRef(true)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
  }, [view])

  const beneficiary = DEMO_BENEFICIARIES.find((b) => b.id === draft.beneficiary)
  const errors = validate(view, draft)
  const errorCount = Object.keys(errors).length
  const err = (id: string) => (attempted[view] || touched.has(id) ? errors[id] : undefined)
  const touch = (id: string) => setTouched((t) => (t.has(id) ? t : new Set(t).add(id)))
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const all = [...ds.exemptions, ...sim.exemptions]
    .filter((e) => e.level === level)
    .filter((e) => filter === 'todos' || scopeContexts(e.scope).includes(filter))
    .sort((a, b) => a.date.localeCompare(b.date))

  function next(target: View) {
    if (errorCount) {
      setAttempted((a) => ({ ...a, [view]: true }))
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    setView(target)
  }

  function confirm() {
    if (errorCount) {
      setAttempted((a) => ({ ...a, [view]: true }))
      return
    }
    if (connection === 'offline') {
      setFailure('sin-conexion')
      return
    }
    setFailure(null)
    setSubmitting(true)
    timer.current = window.setTimeout(() => {
      setSubmitting(false)
      if (permissionDenied) {
        setFailure('permiso')
        onPermissionDenied()
        return
      }
      if (beneficiary) {
        onConfirm({
          id: `sim-${Date.now()}`,
          date: draft.date,
          level: beneficiary.level,
          scope: draft.scope,
          beneficiary: beneficiary.label,
          group: beneficiary.group,
          reason: draft.reason.trim(),
          registeredOn: TODAY,
          simulated: true,
        })
      }
      setView('resultado')
    }, 800)
  }

  function restart() {
    setDraft({ beneficiary: '', scope: 'aula', date: '', reason: '', confirmed: false })
    setAttempted({})
    setTouched(new Set())
    setFailure(null)
    setView('nueva')
  }

  const warnings =
    beneficiary && draft.date && draft.date > TODAY && draft.date <= YEAR_END
      ? scopeContexts(draft.scope).flatMap((context) => {
          const status = contextStatus(ds, sim, draft.date, beneficiary.level, context)
          return status.kind === 'corresponde' || status.kind === 'sin-config'
            ? []
            : [`${CONTEXT_LABEL[context]}: ese día figura como «${statusShort(status, context)}» para ${LEVEL_LABEL[beneficiary.level]}; no se espera registro de nadie en ese contexto.`]
        })
      : []

  const viewTitle: Record<View, string> = {
    lista: 'Exenciones registradas',
    nueva: 'Registrar exención previa',
    'vista-previa': 'Vista previa de la exención',
    resultado: 'Resultado de la demostración',
  }

  return (
    <Modal variant="sheet" labelledBy="exemptions-drawer-title" onClose={onClose} closeOnBackdrop>
      <header className="shrink-0 border-b border-line px-7 pt-6 pb-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Eyebrow>Calendario · contexto autorizado</Eyebrow>
            <h2
              id="exemptions-drawer-title"
              data-autofocus
              tabIndex={-1}
              className="mt-1.5 font-display text-[26px] leading-tight font-semibold focus:outline-none"
            >
              Exenciones previas
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Autorizaciones registradas antes de la jornada para un contexto: puerta, aula o ambos.
            </p>
          </div>
          <CloseButton onClick={onClose} label="Cerrar exenciones previas" />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 ref={headingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
            {viewTitle[view]}
          </h3>
          {view === 'nueva' || view === 'vista-previa' ? (
            <Button
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={() => setView(view === 'nueva' ? 'lista' : 'nueva')}
              disabled={submitting}
            >
              {view === 'nueva' ? 'Volver a la lista' : 'Volver a editar'}
            </Button>
          ) : null}
        </div>

        {attempted[view] && errorCount ? (
          <div ref={summaryRef} tabIndex={-1} role="alert" className="mb-5 rounded-xl border border-danger-line bg-danger-soft px-4 py-3.5">
            <p className="text-sm font-semibold text-danger">
              {errorCount === 1 ? 'Revisa un campo antes de continuar' : `Revisa ${errorCount} campos antes de continuar`}
            </p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {Object.entries(errors).map(([id, message]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(event) => {
                      event.preventDefault()
                      const node = document.getElementById(id)
                      const focusable =
                        node instanceof HTMLFieldSetElement ? node.querySelector<HTMLElement>('input') : node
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
        ) : null}

        {view === 'lista' ? (
          <div className="space-y-6">
            <dl className="grid grid-cols-3 gap-3">
              {CONCEPTS.map((concept) => (
                <div key={concept.title} className="rounded-xl bg-mist px-3.5 py-3">
                  <dt className="text-[13px] font-semibold text-ink">{concept.title}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-ink-2">{concept.text}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-end gap-6">
              <Segmented
                name="ex-level"
                label="Nivel y turno"
                options={[
                  { value: 'primaria', label: 'Primaria · Mañana' },
                  { value: 'secundaria', label: 'Secundaria · Tarde' },
                ]}
                value={level}
                onChange={setLevel}
              />
              <Segmented
                name="ex-context"
                label="Contexto"
                options={[
                  { value: 'todos', label: 'Todos' },
                  { value: 'puerta', label: 'Puerta' },
                  { value: 'aula', label: 'Aula' },
                ]}
                value={filter}
                onChange={setFilter}
              />
            </div>
            {all.length ? (
              <ul className="divide-y divide-line-soft border-y border-line-soft" aria-label="Exenciones previas de ejemplo">
                {all.map((e) => (
                  <li key={e.id} className="flex items-start gap-4 py-4">
                    <DateBadge date={e.date} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{e.beneficiary}</p>
                        {e.date <= TODAY ? (
                          <Tag tone="neutral" size="sm">
                            Jornada pasada
                          </Tag>
                        ) : null}
                        {e.simulated ? (
                          <Tag tone="dashed" size="sm">
                            Simulada · no guardada
                          </Tag>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-2">
                        {e.group} · {capitalize(formatCompact(e.date))}
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink">{e.reason}</p>
                      <p className="mt-1 text-xs text-ink-3">
                        Registrada el {formatShort(e.registeredOn)}, antes de la jornada
                      </p>
                    </div>
                    <ScopeTag scope={e.scope} size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-4 py-4 text-sm text-ink-2">
                {ds.configured || sim.exemptions.length
                  ? 'No hay exenciones previas para este nivel y contexto.'
                  : 'Sin configurar: todavía no hay exenciones previas registradas.'}
              </p>
            )}
          </div>
        ) : null}

        {view === 'nueva' ? (
          <div className="space-y-6">
            <Field
              id="x-beneficiary"
              label="Estudiante o grupo"
              required
              hint="Datos sintéticos: no corresponden a personas reales."
              error={err('x-beneficiary')}
            >
              <select
                id="x-beneficiary"
                value={draft.beneficiary}
                onChange={(event) => set({ beneficiary: event.target.value })}
                onBlur={() => touch('x-beneficiary')}
                aria-invalid={err('x-beneficiary') ? true : undefined}
                aria-describedby={describedBy('x-beneficiary', { hint: true, error: Boolean(err('x-beneficiary')) })}
                className={INPUT_CLASS}
              >
                <option value="">Elige una opción</option>
                {(['primaria', 'secundaria'] as Level[]).map((lv) => (
                  <optgroup key={lv} label={LEVEL_LABEL[lv]}>
                    {DEMO_BENEFICIARIES.filter((b) => b.level === lv).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} · {b.group}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <RadioCards
              idBase="x-scope"
              name="x-scope"
              legend="Contexto autorizado"
              hint="La exención aplica solo en el contexto autorizado. En el otro contexto se espera el registro habitual."
              options={[
                { value: 'puerta', label: 'Puerta', description: 'Solo el registro de ingreso.', icon: SCOPE_ICON.puerta },
                { value: 'aula', label: 'Aula', description: 'Solo la sesión de su sección.', icon: SCOPE_ICON.aula },
                { value: 'ambos', label: 'Puerta y aula', description: 'Ambos contextos.', icon: SCOPE_ICON.ambos },
              ]}
              value={draft.scope}
              onChange={(scope) => set({ scope })}
            />
            <Field
              id="x-date"
              label="Fecha de la jornada"
              required
              hint="Debe ser posterior a la fecha de referencia (13 de mayo de 2026)."
              error={err('x-date')}
              className="max-w-[320px]"
            >
              <input
                id="x-date"
                type="date"
                min={FIRST_FUTURE_DATE}
                max={YEAR_END}
                value={draft.date}
                onChange={(event) => set({ date: event.target.value })}
                onBlur={() => touch('x-date')}
                aria-invalid={err('x-date') ? true : undefined}
                aria-describedby={describedBy('x-date', { hint: true, error: Boolean(err('x-date')) })}
                className={INPUT_CLASS}
              />
            </Field>
            {warnings.length ? (
              <Notice tone="warn" icon={TriangleAlert} compact title="Revisa la fecha">
                <ul className="space-y-1 text-[13px]">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Notice>
            ) : null}
            <Field
              id="x-reason"
              label="Motivo de la autorización"
              required
              hint={`Se conserva en el historial. ${draft.reason.length}/200 caracteres.`}
              error={err('x-reason')}
            >
              <textarea
                id="x-reason"
                rows={3}
                maxLength={200}
                value={draft.reason}
                onChange={(event) => set({ reason: event.target.value })}
                onBlur={() => touch('x-reason')}
                aria-invalid={err('x-reason') ? true : undefined}
                aria-describedby={describedBy('x-reason', { hint: true, error: Boolean(err('x-reason')) })}
                className={cx(INPUT_CLASS, 'h-auto resize-y py-2.5 leading-relaxed')}
              />
            </Field>
          </div>
        ) : null}

        {view === 'vista-previa' && beneficiary ? (
          <div className="space-y-6">
            <dl className="grid grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-mist px-5 py-4 text-sm">
              <dt className="text-ink-2">Estudiante o grupo</dt>
              <dd className="font-medium">{beneficiary.label}</dd>
              <dt className="text-ink-2">Sección o grupo</dt>
              <dd className="font-medium">{beneficiary.group}</dd>
              <dt className="text-ink-2">Nivel y turno</dt>
              <dd className="font-medium">{LEVEL_LABEL[beneficiary.level]}</dd>
              <dt className="text-ink-2">Fecha</dt>
              <dd className="font-medium">{capitalize(formatLong(draft.date))}</dd>
              <dt className="text-ink-2">Motivo</dt>
              <dd className="font-medium">{draft.reason.trim()}</dd>
            </dl>
            <section aria-labelledby="x-effects">
              <h4 id="x-effects" className="text-[13px] font-semibold text-ink">
                Efecto por contexto
              </h4>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {CONTEXTS.map((context) => {
                  const exempt = scopeContexts(draft.scope).includes(context)
                  const Icon = CONTEXT_ICON[context]
                  return (
                    <div key={context} className={cx('rounded-xl px-4 py-3.5', exempt ? 'bg-peach-faint' : 'bg-mist')}>
                      <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                        <Icon className="size-4 text-burgundy" aria-hidden />
                        {CONTEXT_LABEL[context]} · {exempt ? 'Exento' : 'Sin cambios'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-2">
                        {exempt
                          ? context === 'puerta'
                            ? 'No se espera su registro de ingreso ese día y no figurará «Sin ingreso».'
                            : 'La sesión de su sección puede completarse sin su marcación y no se registrará «Ausencia confirmada».'
                          : context === 'puerta'
                            ? 'Se espera su registro de ingreso habitual.'
                            : 'Se espera su asistencia en la sesión de su sección.'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </section>
            <p className="text-xs leading-relaxed text-ink-2">
              Una exención no es una justificación: no modifica registros existentes. Tampoco es una suspensión: solo aplica a
              esta persona o grupo, en el contexto autorizado.
            </p>
            <div>
              <label
                className={cx(
                  'flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy',
                  err('x-confirmed') ? 'border-danger-line bg-danger-soft/40' : draft.confirmed ? 'border-burgundy bg-peach-faint' : 'border-line',
                )}
              >
                <input
                  id="x-confirmed"
                  type="checkbox"
                  checked={draft.confirmed}
                  onChange={(event) => set({ confirmed: event.target.checked })}
                  aria-invalid={err('x-confirmed') ? true : undefined}
                  aria-describedby={err('x-confirmed') ? 'x-confirmed-error' : undefined}
                  className="mt-0.5 size-4 shrink-0 accent-burgundy focus-visible:outline-none"
                />
                <span className="text-sm leading-relaxed text-ink">
                  Confirmo que la autorización es previa a la jornada y corresponde al contexto indicado.
                </span>
              </label>
              {err('x-confirmed') ? <FieldError id="x-confirmed-error">{err('x-confirmed')}</FieldError> : null}
            </div>
            <Notice tone="demo" icon={FlaskConical} compact>
              <span className="text-[13px]">
                Demostración: al confirmar no se guardará nada. En la aplicación real, el servidor valida el permiso y confirma
                el registro.
              </span>
            </Notice>
            {failure === 'sin-conexion' ? (
              <Notice role="alert" tone="warn" icon={WifiOff} title="Sin conexión: no se envió la exención">
                Tu borrador se mantiene. Cuando recuperes la conexión, vuelve a confirmar.
              </Notice>
            ) : null}
            {failure === 'permiso' ? (
              <Notice role="alert" tone="danger" icon={Lock} title="No tienes permiso para registrar exenciones">
                El servidor rechazó la acción para esta cuenta. No se guardó nada. Puedes pedir el permiso a la dirección del
                colegio.
              </Notice>
            ) : null}
          </div>
        ) : null}

        {view === 'resultado' && beneficiary ? (
          <div className="space-y-5">
            <div role="status" className="rounded-2xl border-2 border-dashed border-burgundy/45 bg-ivory px-6 py-5">
              <Tag tone="dashed" icon={FlaskConical}>
                Simulación
              </Tag>
              <p className="mt-3 font-display text-[22px] leading-tight font-semibold text-burgundy">
                Ejemplo de revisión: no se guardaron cambios reales
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink">
                La exención de {beneficiary.label} para el {formatLong(draft.date)} (contexto:{' '}
                {SCOPE_LABEL[draft.scope].toLowerCase()}) se muestra en la lista marcada como «Simulada» durante esta
                sesión. Registrada por {ACCOUNT}.
              </p>
            </div>
            <p className="text-xs leading-relaxed text-ink-2">
              En una implementación real, el registro solo se confirma después de la respuesta del servidor.
            </p>
          </div>
        ) : null}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-mist px-7 py-4">
        <p className="flex items-center gap-2 text-xs text-ink-2">
          <FlaskConical className="size-3.5 text-burgundy" aria-hidden />
          Datos de ejemplo
        </p>
        <div className="flex items-center gap-2">
          {view === 'lista' ? (
            <>
              <Button variant="quiet" onClick={onClose}>
                Cerrar
              </Button>
              <Button variant="primary" icon={Plus} onClick={restart}>
                Registrar exención previa
              </Button>
            </>
          ) : null}
          {view === 'nueva' ? (
            <>
              <Button variant="quiet" onClick={() => setView('lista')}>
                Cancelar
              </Button>
              <Button variant="primary" icon={ShieldCheck} onClick={() => next('vista-previa')} className="min-w-[200px]">
                Previsualizar exención
              </Button>
            </>
          ) : null}
          {view === 'vista-previa' ? (
            <>
              <Button variant="quiet" onClick={() => setView('lista')} disabled={submitting}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                icon={Check}
                onClick={confirm}
                loading={submitting}
                loadingLabel="Confirmando…"
                className="min-w-[200px]"
              >
                Confirmar exención
              </Button>
            </>
          ) : null}
          {view === 'resultado' ? (
            <Button variant="primary" onClick={() => setView('lista')}>
              Volver a la lista
            </Button>
          ) : null}
        </div>
      </footer>
    </Modal>
  )
}
