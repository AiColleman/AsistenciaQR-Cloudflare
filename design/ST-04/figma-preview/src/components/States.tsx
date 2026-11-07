import { useEffect, useState } from 'react'
import { LoaderCircle, LockKeyhole, LogIn, RefreshCw, ServerOff, X } from 'lucide-react'
import { Button, Modal } from './ui'

function Bone({ className }: { className: string }) {
  return <div aria-hidden className={`rounded-md bg-line-soft motion-safe:animate-pulse ${className}`} />
}

export function LoadingState() {
  return (
    <div aria-busy="true" className="space-y-6">
      <p role="status" className="flex items-center gap-2 text-sm text-ink-2">
        <LoaderCircle className="size-4 text-burgundy motion-safe:animate-spin" aria-hidden />
        Cargando calendario y horarios…
      </p>
      <div className="grid grid-cols-[minmax(560px,1fr)_minmax(360px,440px)] rounded-2xl border border-line bg-white">
        <div className="p-7">
          <div className="flex items-start justify-between">
            <div className="space-y-2.5">
              <Bone className="h-7 w-40" />
              <Bone className="h-3.5 w-64" />
            </div>
            <div className="flex gap-2">
              <Bone className="h-9 w-9" />
              <Bone className="h-9 w-9" />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line-soft">
            {Array.from({ length: 35 }, (_, i) => (
              <div key={i} className="h-[88px] bg-white p-2.5">
                <Bone className="h-4 w-5" />
                <Bone className="mt-8 h-3 w-12" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4 border-l border-line-soft p-6">
          <Bone className="h-3 w-28" />
          <Bone className="h-8 w-56" />
          <Bone className="h-4 w-40" />
          <div className="flex gap-2 pt-2">
            <Bone className="h-10 w-44" />
            <Bone className="h-10 w-40" />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-4">
            <Bone className="h-40" />
            <Bone className="h-40" />
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-white p-7">
        <Bone className="h-6 w-48" />
        <Bone className="mt-3 h-4 w-2/3" />
        <div className="mt-6 grid grid-cols-2 gap-12">
          <Bone className="h-36" />
          <Bone className="h-36" />
        </div>
      </div>
    </div>
  )
}

export function ServerErrorState({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <section aria-labelledby="server-title" className="rounded-2xl border border-line bg-white px-10 py-16">
      <div className="mx-auto max-w-[580px] text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-danger-soft text-danger" aria-hidden>
          <ServerOff className="size-6" />
        </span>
        <h2 id="server-title" className="mt-5 font-display text-[28px] leading-tight font-semibold">
          No se pudo cargar la configuración
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          El servidor no respondió. Esto no significa que no haya fechas configuradas ni asistencias registradas: la
          información no está disponible en este momento. No se modificó nada.
        </p>
        <div className="mt-7 flex justify-center">
          <Button
            variant="primary"
            icon={RefreshCw}
            onClick={onRetry}
            loading={retrying}
            loadingLabel="Reintentando…"
            className="min-w-[180px]"
          >
            Reintentar la carga
          </Button>
        </div>
        <p className="mt-4 text-xs text-ink-3">Si el problema continúa, avisa al equipo de soporte del colegio.</p>
      </div>
    </section>
  )
}

export function SessionExpiredDialog({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  return (
    <Modal variant="center" size="sm" alert labelledBy="session-title" describedBy="session-desc" onClose={onClose}>
      <div className="px-7 pt-7 pb-6">
        <span className="grid size-11 place-items-center rounded-full bg-peach-soft text-burgundy" aria-hidden>
          <LockKeyhole className="size-5" />
        </span>
        <h2
          id="session-title"
          data-autofocus
          tabIndex={-1}
          className="mt-4 font-display text-[24px] leading-tight font-semibold focus:outline-none"
        >
          Tu sesión venció
        </h2>
        <p id="session-desc" className="mt-2 text-sm leading-relaxed text-ink-2">
          Por seguridad, la sesión se cerró tras un periodo de inactividad. Vuelve a iniciar sesión para continuar. Los cambios
          que no confirmaste no se guardaron.
        </p>
      </div>
      <footer className="flex justify-end gap-2 border-t border-line bg-mist px-7 py-4">
        <Button variant="quiet" onClick={onClose}>
          Cerrar
        </Button>
        <Button variant="primary" icon={LogIn} onClick={onLogin}>
          Volver a iniciar sesión
        </Button>
      </footer>
    </Modal>
  )
}

export function Toast({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  const [closing, setClosing] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (closing || hovered || focused) return
    const timer = window.setTimeout(() => setClosing(true), 5700)
    return () => window.clearTimeout(timer)
  }, [closing, hovered, focused])

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(onDismiss, 300)
    return () => window.clearTimeout(timer)
  }, [closing, onDismiss])

  return (
    <div role="status" aria-live="polite" aria-atomic="true"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
      className={`fixed bottom-5 left-[288px] z-30 flex max-w-[520px] items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-[0_16px_40px_-20px_rgb(44_35_32/0.45)] transition-opacity duration-300 ease-out ${closing ? 'pointer-events-none opacity-0' : 'opacity-100 motion-safe:animate-toast-in'}`}>
      <p className="text-sm leading-relaxed text-ink">{text}</p>
      <button
        type="button"
        onClick={() => setClosing(true)}
        disabled={closing}
        aria-label="Cerrar aviso"
        className="-mr-1 grid size-7 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-mist"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
}
