import { BookOpen, CalendarX, CircleCheck, CircleDashed, CircleMinus, DoorOpen, Split, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ContextStatus, Context, Scope } from '../lib/model'
import { SCOPE_LABEL, statusTitle } from '../lib/model'
import { cx, Tag } from './ui'

export const CONTEXT_ICON: Record<Context, LucideIcon> = { puerta: DoorOpen, aula: BookOpen }
export const SCOPE_ICON: Record<Scope, LucideIcon> = { puerta: DoorOpen, aula: BookOpen, ambos: Split }

export function ScopeTag({ scope, size = 'md' }: { scope: Scope; size?: 'sm' | 'md' }) {
  return (
    <Tag tone="outline" icon={SCOPE_ICON[scope]} size={size}>
      {SCOPE_LABEL[scope]}
    </Tag>
  )
}

const STATUS_STYLE: Record<ContextStatus['kind'], { icon: LucideIcon; className: string }> = {
  corresponde: { icon: CircleCheck, className: 'text-ink' },
  suspendido: { icon: CircleMinus, className: 'text-burgundy' },
  feriado: { icon: CalendarX, className: 'text-burgundy' },
  'no-lectivo': { icon: CircleMinus, className: 'text-ink-2' },
  conflicto: { icon: TriangleAlert, className: 'text-warn' },
  'sin-config': { icon: CircleDashed, className: 'text-ink-2' },
}

export function StatusLine({
  status,
  context,
  className,
  text,
}: {
  status: ContextStatus
  context: Context
  className?: string
  text?: string
}) {
  const style = STATUS_STYLE[status.kind]
  const Icon = style.icon
  return (
    <p className={cx('flex items-start gap-1.5 text-[13px] leading-snug font-semibold', style.className, className)}>
      <Icon className="mt-px size-4 shrink-0" aria-hidden />
      <span>{text ?? statusTitle(status, context)}</span>
    </p>
  )
}
