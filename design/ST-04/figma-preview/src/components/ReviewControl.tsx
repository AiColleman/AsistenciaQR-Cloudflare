import { useRef, useState } from 'react'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button, CloseButton, INPUT_CLASS } from './ui'

export type ReviewStateId =
  | 'disponible'
  | 'cargando'
  | 'sin-config'
  | 'horario-invalido'
  | 'error-campo'
  | 'retroactiva'
  | 'controles-existentes'
  | 'ambito-puerta'
  | 'ambito-aula'
  | 'ambito-ambos'
  | 'conflicto-excepciones'
  | 'servidor'
  | 'sin-conexion'
  | 'sesion-vencida'
  | 'permiso'
  | 'conflicto-version'
  | 'confirmacion'

export const REVIEW_STATES: { id: ReviewStateId; group: string; label: string; description: string }[] = [
  {
    id: 'disponible',
    group: 'Contenido',
    label: 'Contenido disponible',
    description: 'Calendario de ejemplo con días con clases, días sin clases y un historial ilustrativo.',
  },
  {
    id: 'cargando',
    group: 'Contenido',
    label: 'Cargando',
    description: 'Ejemplo visual de carga. No se consulta un servicio real; los botones conservan su lugar.',
  },
  {
    id: 'sin-config',
    group: 'Contenido',
    label: 'Sin configuración',
    description: 'Año escolar de ejemplo sin calendario, horarios ni versiones registrados.',
  },
  {
    id: 'horario-invalido',
    group: 'Configuración y reglas',
    label: 'Horario inválido: apertura posterior al cierre',
    description: 'Abre los horarios con valores de prueba en los que la apertura queda después del cierre.',
  },
  {
    id: 'error-campo',
    group: 'Configuración y reglas',
    label: 'Error de campo',
    description: 'Abre la confirmación con el motivo vacío: el error aparece junto al campo.',
  },
  {
    id: 'retroactiva',
    group: 'Configuración y reglas',
    label: 'Cambio en una fecha pasada',
    description: 'Una fecha pasada necesita revisión del impacto; el ejemplo no modifica registros históricos.',
  },
  {
    id: 'controles-existentes',
    group: 'Configuración y reglas',
    label: 'Fecha futura con un control ya creado',
    description: 'El 20 de mayo incluye un control sintético ya creado. El cambio requiere revisión aunque la fecha sea futura.',
  },
  {
    id: 'ambito-puerta',
    group: 'Configuración y reglas',
    label: 'Cambio solo en ingreso al colegio',
    description: 'Fecha sin registro de ingreso; la asistencia en aula mantiene su propio calendario.',
  },
  {
    id: 'ambito-aula',
    group: 'Configuración y reglas',
    label: 'Cambio solo en asistencia en aula',
    description: 'Fecha sin clases en aula; el ingreso al colegio mantiene su propio calendario.',
  },
  {
    id: 'ambito-ambos',
    group: 'Configuración y reglas',
    label: 'Cambio en ambos controles',
    description: 'Día sin clases para ambos controles y niveles por el alcance seleccionado.',
  },
  {
    id: 'conflicto-excepciones',
    group: 'Configuración y reglas',
    label: 'Configuración incompatible',
    description: 'Ejemplo de validación al configurar: se pide revisar la otra configuración y no se elige una automáticamente.',
  },
  {
    id: 'servidor',
    group: 'Disponibilidad y acceso',
    label: 'Error al cargar',
    description: 'Ejemplo de error de carga. No significa que haya cero faltas ni demuestra una conexión real.',
  },
  {
    id: 'sin-conexion',
    group: 'Disponibilidad y acceso',
    label: 'Sin conexión',
    description: 'Ejemplo visual sin conexión: permite consultar el contenido de muestra, pero no confirmar cambios.',
  },
  {
    id: 'sesion-vencida',
    group: 'Disponibilidad y acceso',
    label: 'Sesión vencida',
    description: 'Ejemplo visual de sesión vencida. No existe una sesión real ni se guardaron cambios.',
  },
  {
    id: 'permiso',
    group: 'Disponibilidad y acceso',
    label: 'Permiso denegado',
    description: 'Ejemplo de rechazo por falta de permiso. La autorización real corresponderá al servidor.',
  },
  {
    id: 'conflicto-version',
    group: 'Disponibilidad y acceso',
    label: 'Versión desactualizada',
    description: 'Ejemplo de una versión más reciente mientras se revisaba el cambio. No intervino otra cuenta real.',
  },
  {
    id: 'confirmacion',
    group: 'Resultado',
    label: 'Confirmación de ejemplo (simulada)',
    description: 'Resultado después de confirmar, identificado como simulación.',
  },
]

const GROUPS = Array.from(new Set(REVIEW_STATES.map((s) => s.group)))

export function ReviewControl({
  state,
  onChange,
  onReset,
}: {
  state: ReviewStateId
  onChange: (state: ReviewStateId) => void
  onReset: () => void
}) {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const current = REVIEW_STATES.find((s) => s.id === state) ?? REVIEW_STATES[0]

  function close() {
    setOpen(false)
    toggleRef.current?.focus()
  }

  return (
    <div className="fixed right-5 bottom-5 z-30 flex flex-col items-end gap-2">
      {open ? (
        <div
          id="review-panel"
          role="region"
          aria-label="Control de revisión"
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
          className="w-[360px] rounded-xl border border-dashed border-ink-3/60 bg-white p-4 shadow-[0_18px_44px_-22px_rgb(44_35_32/0.45)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">Control de revisión · ST-04</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">
                Solo para revisar estados de ejemplo. No forma parte del producto final.
              </p>
            </div>
            <CloseButton onClick={close} label="Ocultar control de revisión" />
          </div>
          <label htmlFor="review-state" className="mt-3 block text-[13px] font-semibold text-ink">
            Estado de ejemplo
          </label>
          <select
            id="review-state"
            value={state}
            onChange={(event) => onChange(event.target.value as ReviewStateId)}
            aria-describedby="review-state-desc"
            className={`${INPUT_CLASS} mt-1.5`}
          >
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {REVIEW_STATES.filter((s) => s.group === group).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p id="review-state-desc" className="mt-2 text-xs leading-relaxed text-ink-2">
            {current.description}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
            <p className="text-[11px] leading-snug text-ink-3">Cada estado parte de los mismos datos de ejemplo.</p>
            <Button size="sm" variant="quiet" icon={RotateCcw} onClick={onReset}>
              Restablecer
            </Button>
          </div>
        </div>
      ) : null}
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? 'review-panel' : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 max-w-[360px] items-center gap-2 rounded-full border border-dashed border-ink-3/60 bg-white px-3.5 text-xs text-ink-2 shadow-[0_8px_24px_-16px_rgb(44_35_32/0.5)] hover:text-ink"
      >
        <SlidersHorizontal className="size-3.5 shrink-0" aria-hidden />
        <span className="shrink-0">Revisión:</span>
        <span className="truncate font-semibold text-ink">{current.label}</span>
      </button>
    </div>
  )
}
