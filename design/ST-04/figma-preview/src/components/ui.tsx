import { useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from 'react'
import { CircleAlert, LoaderCircle, X, type LucideIcon } from 'lucide-react'

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ */
/* Botones                                                             */
/* ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet'
type ButtonSize = 'sm' | 'compact' | 'md'

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed'
const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  compact: 'h-9 px-3 text-[13px]',
  md: 'h-10 px-4 text-sm',
}
const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-burgundy text-white shadow-[0_1px_0_rgb(44_35_32/0.08)] hover:bg-burgundy-strong active:bg-burgundy-deep disabled:bg-burgundy/45 disabled:shadow-none',
  secondary:
    'border border-line bg-white text-ink hover:border-[#cdb6a9] hover:bg-mist disabled:text-ink-3 disabled:hover:border-line disabled:hover:bg-white',
  ghost: 'text-burgundy hover:bg-peach-faint disabled:text-ink-3 disabled:hover:bg-transparent',
  quiet: 'text-ink-2 hover:bg-mist hover:text-ink disabled:text-ink-3 disabled:hover:bg-transparent',
}

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  iconRight?: LucideIcon
  loading?: boolean
  loadingLabel?: string
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  loadingLabel,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(BUTTON_BASE, BUTTON_SIZE[size], BUTTON_VARIANT[variant], className)}
      {...rest}
    >
      {loading ? (
        <LoaderCircle className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden />
      ) : Icon ? (
        <Icon className="size-4 shrink-0" aria-hidden />
      ) : null}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
      {IconRight && !loading ? <IconRight className="size-4 shrink-0" aria-hidden /> : null}
    </button>
  )
}

export function IconButton({
  label,
  icon: Icon,
  className,
  ...rest
}: ComponentPropsWithRef<'button'> & { label: string; icon: LucideIcon }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-grid size-9 place-items-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:text-ink-3/60 disabled:hover:bg-white',
        className,
      )}
      {...rest}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  )
}

export function CloseButton({ onClick, label = 'Cerrar' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-grid size-9 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-mist hover:text-ink"
    >
      <X className="size-5" aria-hidden />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Etiquetas                                                           */
/* ------------------------------------------------------------------ */

export type TagTone = 'neutral' | 'burgundy' | 'peach' | 'warn' | 'danger' | 'outline' | 'dashed' | 'solid'

const TAG_TONE: Record<TagTone, string> = {
  neutral: 'bg-mist text-ink-2 border border-line-soft',
  burgundy: 'bg-white text-burgundy border border-burgundy/35',
  peach: 'bg-peach-soft text-burgundy border border-peach/70',
  warn: 'bg-warn-soft text-warn border border-warn-line',
  danger: 'bg-danger-soft text-danger border border-danger-line',
  outline: 'bg-white text-ink-2 border border-line',
  dashed: 'bg-white text-burgundy border border-dashed border-burgundy/55',
  solid: 'bg-burgundy text-white border border-burgundy',
}

export function Tag({
  tone = 'neutral',
  icon: Icon,
  children,
  className,
  size = 'md',
}: {
  tone?: TagTone
  icon?: LucideIcon
  children: ReactNode
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <span
      className={cx(
        'inline-flex max-w-full shrink-0 items-center gap-1 rounded-md font-medium whitespace-nowrap',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        TAG_TONE[tone],
        className,
      )}
    >
      {Icon ? <Icon className={size === 'sm' ? 'size-3' : 'size-3.5'} aria-hidden /> : null}
      <span className="truncate">{children}</span>
    </span>
  )
}

/** Valor vacío explícito: nunca se reemplaza por una hora inventada. */
export function Unset({ children = 'Sin configurar' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center rounded-md border border-dashed border-[#d3bfb4] bg-white px-2 text-xs text-ink-2">
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Avisos                                                              */
/* ------------------------------------------------------------------ */

export type NoticeTone = 'info' | 'warn' | 'danger' | 'demo' | 'neutral'

const NOTICE_TONE: Record<NoticeTone, { box: string; icon: string; title: string }> = {
  info: { box: 'border-peach/70 bg-peach-faint', icon: 'text-burgundy', title: 'text-ink' },
  warn: { box: 'border-warn-line bg-warn-soft', icon: 'text-warn', title: 'text-warn' },
  danger: { box: 'border-danger-line bg-danger-soft', icon: 'text-danger', title: 'text-danger' },
  demo: { box: 'border-dashed border-burgundy/50 bg-white', icon: 'text-burgundy', title: 'text-burgundy' },
  neutral: { box: 'border-line bg-mist', icon: 'text-ink-2', title: 'text-ink' },
}

export function Notice({
  tone = 'info',
  icon: Icon,
  title,
  children,
  actions,
  className,
  role,
  id,
  compact = false,
}: {
  tone?: NoticeTone
  icon?: LucideIcon
  title?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  className?: string
  role?: 'alert' | 'status'
  id?: string
  compact?: boolean
}) {
  const t = NOTICE_TONE[tone]
  return (
    <div
      id={id}
      role={role}
      className={cx('flex gap-3 rounded-xl border', compact ? 'px-3.5 py-3' : 'px-4 py-3.5', t.box, className)}
    >
      {Icon ? <Icon className={cx('mt-0.5 size-[18px] shrink-0', t.icon)} aria-hidden /> : null}
      <div className="min-w-0 flex-1">
        {title ? <p className={cx('text-sm font-semibold', t.title)}>{title}</p> : null}
        {children ? (
          <div className={cx('text-sm leading-relaxed text-ink', title ? 'mt-0.5' : '')}>{children}</div>
        ) : null}
        {actions ? <div className="mt-3 flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Campos                                                              */
/* ------------------------------------------------------------------ */

export const INPUT_CLASS =
  'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-3 hover:border-[#cdb6a9] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-burgundy aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-soft/50 disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-3'

export function describedBy(id: string, opts: { hint?: boolean; error?: boolean; extra?: string }) {
  return [opts.hint ? `${id}-hint` : null, opts.error ? `${id}-error` : null, opts.extra ?? null]
    .filter(Boolean)
    .join(' ') || undefined
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-danger">
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-semibold text-ink">
        {label}
        {required ? <span className="font-normal text-ink-2"> (obligatorio)</span> : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-0.5 text-xs leading-relaxed text-ink-2">
          {hint}
        </p>
      ) : null}
      <div className="mt-1.5">{children}</div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  )
}

export interface RadioOption<T extends string> {
  value: T
  label: string
  description?: string
  icon?: LucideIcon
  disabled?: boolean
}

export function RadioCards<T extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  columns = 3,
  error,
  idBase,
}: {
  name: string
  legend: ReactNode
  hint?: ReactNode
  options: RadioOption<T>[]
  value: T | null | ''
  onChange: (value: T) => void
  columns?: 2 | 3
  error?: string
  idBase: string
}) {
  return (
    <fieldset
      id={idBase}
      tabIndex={-1}
      aria-describedby={describedBy(idBase, { hint: Boolean(hint), error: Boolean(error) })}
      className="min-w-0 focus:outline-none"
    >
      <legend className="text-[13px] font-semibold text-ink">{legend}</legend>
      {hint ? (
        <p id={`${idBase}-hint`} className="mt-0.5 text-xs leading-relaxed text-ink-2">
          {hint}
        </p>
      ) : null}
      <div className={cx('mt-2 grid gap-2', columns === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {options.map((option) => {
          const checked = value === option.value
          const Icon = option.icon
          return (
            <label
              key={option.value}
              className={cx(
                'relative flex cursor-pointer gap-3 rounded-xl border bg-white p-3.5 transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy',
                checked ? 'border-burgundy bg-peach-faint' : 'border-line hover:border-[#cdb6a9]',
                error && !checked ? 'border-danger-line' : '',
                option.disabled ? 'cursor-not-allowed opacity-60' : '',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cx(
                  'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                  checked ? 'border-burgundy' : 'border-ink-3',
                )}
              >
                {checked ? <span className="size-2 rounded-full bg-burgundy" /> : null}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {Icon ? <Icon className="size-4 text-burgundy" aria-hidden /> : null}
                  {option.label}
                </span>
                {option.description ? (
                  <span className="mt-1 block text-xs leading-relaxed text-ink-2">{option.description}</span>
                ) : null}
              </span>
            </label>
          )
        })}
      </div>
      {error ? <FieldError id={`${idBase}-error`}>{error}</FieldError> : null}
    </fieldset>
  )
}

/** Control segmentado accesible basado en radios nativos. */
export function Segmented<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
  disabled,
  hideLabel = false,
}: {
  name: string
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  hideLabel?: boolean
}) {
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className={hideLabel ? 'sr-only' : 'mb-1.5 text-xs font-medium text-ink-2'}>{label}</legend>
      <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={cx(
                'relative inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-burgundy',
                checked ? 'bg-burgundy text-white' : 'text-ink-2 hover:bg-mist hover:text-ink',
                disabled ? 'cursor-not-allowed opacity-60' : '',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/* ------------------------------------------------------------------ */
/* Diálogo nativo (modal centrado o panel lateral)                     */
/* ------------------------------------------------------------------ */

export function Modal({
  variant,
  size = 'lg',
  labelledBy,
  describedBy: described,
  onClose,
  closeOnBackdrop = false,
  alert = false,
  className,
  children,
}: {
  variant: 'center' | 'sheet'
  size?: 'sm' | 'lg'
  labelledBy: string
  describedBy?: string
  onClose: () => void
  closeOnBackdrop?: boolean
  alert?: boolean
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!dialog.open) dialog.showModal()
    const target = dialog.querySelector<HTMLElement>('[data-autofocus]')
    target?.focus()
    return () => {
      if (dialog.open) dialog.close()
      // Devuelve el foco al control que abrió el diálogo.
      if (previous && previous.isConnected) previous.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      role={alert ? 'alertdialog' : undefined}
      aria-labelledby={labelledBy}
      aria-describedby={described}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose()
      }}
      className={cx(
        'hidden overflow-hidden bg-white p-0 text-ink open:flex open:flex-col',
        variant === 'sheet'
          ? 'm-0 ml-auto h-dvh max-h-dvh w-[min(640px,100vw)] max-w-none border-l border-line shadow-[-24px_0_64px_-32px_rgb(44_35_32/0.35)] motion-safe:animate-sheet-in'
          : cx(
              'm-auto max-h-[calc(100dvh-48px)] max-w-none rounded-2xl border border-line shadow-[0_32px_80px_-32px_rgb(44_35_32/0.45)] motion-safe:animate-modal-in',
              size === 'sm' ? 'w-[min(520px,calc(100vw-48px))]' : 'w-[min(920px,calc(100vw-48px))]',
            ),
        className,
      )}
    >
      {children}
    </dialog>
  )
}

export function SectionTitle({
  children,
  id,
  className,
}: {
  children: ReactNode
  id?: string
  className?: string
}) {
  return (
    <h2 id={id} className={cx('font-display text-[22px] leading-tight font-semibold tracking-[-0.005em] text-ink', className)}>
      {children}
    </h2>
  )
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase', className)}>{children}</p>
  )
}
