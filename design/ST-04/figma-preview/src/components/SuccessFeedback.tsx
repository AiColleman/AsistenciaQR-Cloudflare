import { useEffect, useId, useRef, type CSSProperties } from 'react'

const CONFETTI = [
  { x: 18, y: 24, dx: -8, dy: -8, angle: -25 },
  { x: 39, y: 13, dx: -3, dy: -11, angle: 20 },
  { x: 67, y: 15, dx: 5, dy: -10, angle: -35 },
  { x: 83, y: 35, dx: 10, dy: -4, angle: 35 },
  { x: 81, y: 67, dx: 9, dy: 6, angle: -25 },
  { x: 62, y: 84, dx: 4, dy: 9, angle: 30 },
  { x: 28, y: 80, dx: -6, dy: 8, angle: -30 },
  { x: 13, y: 55, dx: -10, dy: 2, angle: 25 },
]

function playConfirmationSound() {
  let audio: AudioContext | undefined
  let timer: number | undefined
  let disposed = false
  try {
    audio = new AudioContext()
    const context = audio
    void context.resume().then(() => {
      if (disposed || context.state !== 'running') return
      const now = context.currentTime
      for (const [frequency, offset] of [[659.25, 0], [987.77, 0.1]]) {
        const note = context.createOscillator()
        const volume = context.createGain()
        note.type = 'sine'
        note.frequency.value = frequency
        volume.gain.setValueAtTime(0.0001, now + offset)
        volume.gain.exponentialRampToValueAtTime(0.045, now + offset + 0.015)
        volume.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.3)
        note.connect(volume)
        volume.connect(context.destination)
        note.start(now + offset)
        note.stop(now + offset + 0.32)
      }
      timer = window.setTimeout(() => { void context.close().catch(() => {}) }, 600)
    }).catch(() => {})
  } catch {
    // The visible confirmation also works when sound is unavailable.
  }
  return () => {
    disposed = true
    if (timer !== undefined) window.clearTimeout(timer)
    if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
  }
}

export function SuccessFeedback({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const id = useId()
  const messageId = `${id}-message`

  useEffect(() => {
    const dialog = dialogRef.current
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog?.showModal()
    messageRef.current?.focus()
    const stopSound = playConfirmationSound()
    const timer = window.setTimeout(onDismiss, 2800)
    return () => {
      window.clearTimeout(timer)
      stopSound()
      if (dialog?.open) dialog.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [onDismiss])

  return (
    <dialog ref={dialogRef} className="success-feedback" aria-labelledby={messageId}
      onCancel={(event) => { event.preventDefault(); onDismiss() }}>
      <div className="success-feedback-content" role="status" aria-live="polite" aria-atomic="true">
        <svg viewBox="0 0 100 100" className="success-feedback-symbol" aria-hidden="true">
          <circle cx="50" cy="50" r="29" className="success-feedback-disc" />
          <circle cx="50" cy="50" r="29" pathLength="1" className="success-feedback-ring" />
          <path d="M36 50 L46 60 L65 40" pathLength="1" className="success-feedback-tick" />
          {CONFETTI.map((piece, index) => (
            <rect key={index} x={piece.x} y={piece.y} width="2.5" height="5" rx="1"
              className="success-feedback-confetti" style={{
              '--dx': `${piece.dx}px`, '--dy': `${piece.dy}px`, '--angle': `${piece.angle}deg`,
              transformOrigin: `${piece.x}px ${piece.y}px`,
            } as CSSProperties} />
          ))}
        </svg>
        <p ref={messageRef} id={messageId} tabIndex={-1} className="success-feedback-message">{message}</p>
      </div>
    </dialog>
  )
}
