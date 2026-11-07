import { CalendarDays, ClipboardCheck, House, School, Settings, UserRound, Users, type LucideIcon } from 'lucide-react'
import { cx } from './ui'

interface NavItem {
  label: string
  icon: LucideIcon
  active?: boolean
  children?: { label: string; icon: LucideIcon; current?: boolean }[]
}

const NAV: NavItem[] = [
  { label: 'Mi espacio', icon: House },
  { label: 'Asistencia', icon: ClipboardCheck },
  { label: 'Estudiantes', icon: Users },
  { label: 'Estructura escolar', icon: School },
  {
    label: 'Configuración',
    icon: Settings,
    active: true,
    children: [{ label: 'Horarios y calendario', icon: CalendarDays, current: true }],
  },
]

export function Sidebar({ onDemoNavigate }: { onDemoNavigate: (label: string) => void }) {
  return (
    <aside className="sticky top-0 flex h-dvh w-[264px] shrink-0 flex-col bg-burgundy-deep text-ivory">
      {/* Firma institucional aprobada: sin logotipo, iniciales ni fotografía. */}
      <div className="px-8 pt-9 pb-7">
        <p className="font-display text-[15px] font-semibold tracking-[0.1em] text-peach">I.E.P.</p>
        <p className="mt-2 font-display text-[27px] leading-[1.08] font-semibold tracking-[-0.01em] text-ivory">
          <span className="block">María Parado</span>
          <span className="block">de Bellido</span>
        </p>
        <p className="mt-3 text-[13px] text-ivory/72">Asistencia escolar</p>
      </div>
      <div className="mx-8 h-px bg-ivory/16" role="presentation" />
      <nav aria-label="Navegación principal" className="px-4 pt-5">
        <ul className="space-y-0.5">
          {NAV.map((item) => (
            <li key={item.label}>
              <a
                href="#"
                onClick={(event) => {
                  event.preventDefault()
                  if (!item.active) onDemoNavigate(item.label)
                }}
                className={cx(
                  'flex h-10 items-center gap-3 rounded-lg px-4 text-sm transition-colors focus-visible:outline-peach',
                  item.active ? 'font-semibold text-ivory' : 'text-ivory/78 hover:bg-ivory/8 hover:text-ivory',
                )}
              >
                <item.icon className={cx('size-[18px]', item.active ? 'text-peach' : 'text-ivory/70')} aria-hidden />
                {item.label}
              </a>
              {item.children ? (
                <ul className="mt-0.5 mb-1 ml-[25px] border-l border-ivory/16 pl-2">
                  {item.children.map((child) => (
                    <li key={child.label}>
                      <a
                        href="#contenido"
                        aria-current={child.current ? 'page' : undefined}
                        className={cx(
                          'relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] transition-colors focus-visible:outline-peach',
                          child.current
                            ? 'bg-ivory/12 font-semibold text-ivory before:absolute before:top-2 before:bottom-2 before:-left-[9px] before:w-[2px] before:rounded-full before:bg-peach'
                            : 'text-ivory/78 hover:bg-ivory/8',
                        )}
                      >
                        <child.icon className="size-4 text-peach" aria-hidden />
                        {child.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

export function TopBar() {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-white px-10">
      <nav aria-label="Ruta de ubicación">
        <ol className="flex items-center gap-2 text-sm">
          <li className="text-ink-2">Administración</li>
          <li aria-hidden className="text-line">
            /
          </li>
          <li aria-current="page" className="font-medium text-ink">
            Horarios y calendario
          </li>
        </ol>
      </nav>
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-peach-soft text-burgundy" aria-hidden>
          <UserRound className="size-[18px]" />
        </span>
        <p className="text-sm">
          <span className="font-medium text-ink">Administración</span>
        </p>
      </div>
    </header>
  )
}
