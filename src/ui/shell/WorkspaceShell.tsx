'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  DoorOpen,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  fetchWorkspace,
  logoutWorkspace,
  type WorkspacePayload,
  type WorkspaceRole,
  type WorkspaceSchool,
} from '@/ui/lib/workspace-api';
import { isSoundEnabled, setSoundEnabled, soundFX } from '@/ui/lib/sound';
import { CommandPalette } from '@/ui/components/CommandPalette';
import { AdminHomeScreen } from '@/ui/screens/AdminHomeScreen';

type ActiveSection =
  | 'inicio'
  | 'puerta'
  | 'aula'
  | 'supervision'
  | 'estudiantes'
  | 'importar'
  | 'carnets'
  | 'familias'
  | 'estructura'
  | 'horarios'
  | 'personal';

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  ADMIN: 'Administrador',
  TEACHER: 'Docente',
  CONTROL_STAFF: 'Control de puerta',
  GUARDIAN: 'Apoderado',
};

const SECTION_LABELS: Record<ActiveSection, string> = {
  inicio: 'Panel institucional',
  puerta: 'Control de puerta',
  aula: 'Monitor de aulas',
  supervision: 'Supervisión y reportes',
  estudiantes: 'Estudiantes',
  importar: 'Importar padrón Excel',
  carnets: 'Carnets y credenciales QR',
  familias: 'Apoderados y vínculos',
  estructura: 'Estructura escolar',
  horarios: 'Horarios y calendario',
  personal: 'Personal del colegio',
};

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-PE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function WorkspaceShell() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired' | 'forbidden' | 'unavailable' | 'offline'>('loading');
  const [payload, setPayload] = useState<WorkspacePayload | null>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>('inicio');
  const [soundOn, setSoundOn] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  const loadSession = useCallback(async (withChime = false) => {
    setRefreshing(true);
    const res = await fetchWorkspace();
    setRefreshing(false);
    if (res.status !== 'ready') {
      setStatus(res.status);
      return;
    }
    setPayload(res.data);
    setStatus('ready');
    setRefreshToken((n) => n + 1);
    if (withChime) soundFX.success();
  }, []);

  useEffect(() => {
    void loadSession(false);
  }, [loadSession]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => {
          const next = !prev;
          if (next) soundFX.open();
          else soundFX.close();
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const school: WorkspaceSchool | null = payload?.schools?.[0] ?? null;
  const primaryRole: WorkspaceRole | null = school?.roles?.[0] ?? null;

  // For non-ADMIN roles not yet redesigned into native React (Entregas 4-6), seamlessly route to /workspace-legacy so they continue working 100%
  useEffect(() => {
    if (status === 'ready' && primaryRole && primaryRole !== 'ADMIN') {
      window.location.replace('/workspace-legacy');
    }
  }, [status, primaryRole]);

  const navItems = useMemo(
    () => [
      { id: 'inicio' as const, label: 'Panel institucional', icon: LayoutDashboard, badge: 'Nuevo' },
      { id: 'puerta' as const, label: 'Control de puerta', icon: DoorOpen },
      { id: 'aula' as const, label: 'Monitor de aulas', icon: ClipboardCheck },
      { id: 'supervision' as const, label: 'Supervisión y reportes', icon: ShieldCheck },
      { id: 'estudiantes' as const, label: 'Estudiantes', icon: Users },
      { id: 'estructura' as const, label: 'Estructura escolar', icon: Building2 },
      { id: 'horarios' as const, label: 'Horarios y calendario', icon: CalendarClock },
      { id: 'personal' as const, label: 'Personal del colegio', icon: UserCog },
    ],
    []
  );

  const initials = useMemo(() => {
    const name = payload?.displayName || '';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  }, [payload?.displayName]);

  const handleSelectNav = (next: string) => {
    soundFX.tick();
    setMobileMenuOpen(false);
    if (next === 'inicio') {
      setActiveSection('inicio');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setActiveSection(next as ActiveSection);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) soundFX.success();
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    soundFX.close();
    const ok = await logoutWorkspace();
    if (ok) {
      window.location.replace('/login');
    } else {
      setLoggingOut(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="workspace-ambient-bg flex min-h-screen items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-8 text-center shadow-[0_24px_60px_-24px_rgba(30,18,22,0.16)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-wine-soft text-wine">
            <RefreshCw className="h-5 w-5 animate-spin" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-medium text-ink">
            Preparando tu espacio
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Verificando sesión y contexto de I.E.P. María Parado de Bellido…
          </p>
        </motion.div>
      </div>
    );
  }

  if (status !== 'ready' || !payload || !school) {
    return (
      <div className="workspace-ambient-bg flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-8">
          <h1 className="font-serif text-2xl font-medium text-ink">
            {status === 'expired'
              ? 'Tu sesión ha terminado'
              : status === 'forbidden'
                ? 'Acceso pendiente'
                : 'No pudimos conectar con tu espacio'}
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            {status === 'expired'
              ? 'Vuelve a iniciar sesión para ingresar al espacio institucional.'
              : 'Verifica tu conexión e intenta nuevamente.'}
          </p>
          <div className="mt-6 flex gap-3">
            {status === 'expired' || status === 'forbidden' ? (
              <a
                href="/login"
                className="btn-shine-pro inline-flex items-center justify-center rounded-xl bg-wine px-4 py-2.5 text-sm font-semibold text-white hover:bg-wine-hover"
              >
                Ir a inicio de sesión
              </a>
            ) : (
              <button
                type="button"
                onClick={() => void loadSession(false)}
                className="rounded-xl bg-wine px-4 py-2.5 text-sm font-semibold text-white hover:bg-wine-hover"
              >
                Reintentar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (primaryRole !== 'ADMIN') {
    return (
      <div className="workspace-ambient-bg flex min-h-screen items-center justify-center p-6">
        <p className="text-sm text-ink-secondary">Redirigiendo a tu espacio de {ROLE_LABELS[primaryRole || 'GUARDIAN']}…</p>
      </div>
    );
  }

  return (
    <div className="workspace-ambient-bg flex min-h-screen">
      {/* Desktop Institutional Wine Rail */}
      <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 flex-col border-r border-peach/15 bg-gradient-to-b from-[#4e1424] via-[#3c0e1b] to-[#2c0913] px-4 py-6 text-[#fff7f1] lg:flex">
        <a
          href="/"
          className="mb-6 block border-b border-white/12 px-2 pb-5 transition-opacity hover:opacity-90"
        >
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.2em] text-peach">
            I.E.P.
          </span>
          <span className="mt-1.5 block font-serif text-[22px] font-medium leading-[1.16] tracking-[-0.02em] text-[#fffaf5]">
            María Parado
            <br />
            de Bellido
          </span>
          <span className="mt-2.5 block text-xs text-[#ecd6cb]/75">Asistencia escolar</span>
        </a>

        <nav aria-label="Navegación principal" className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              activeSection === item.id ||
              (item.id === 'estudiantes' && ['importar', 'carnets', 'familias'].includes(activeSection));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                  active ? 'text-[#3c0e1b]' : 'text-[#f8e7df]/85 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#fff9f4] shadow-[0_6px_18px_-6px_rgba(12,2,6,0.45)]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-wine' : 'text-peach/80'
                  }`}
                />
                <span className="relative z-10 flex-1 truncate">{item.label}</span>
                {item.badge && (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      active ? 'bg-wine-soft text-wine' : 'bg-peach/20 text-peach'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-white/12 pt-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach/20 text-xs font-bold text-peach">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{payload.displayName}</p>
              <p className="text-[11px] text-peach/80">{ROLE_LABELS[primaryRole]}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-[272px] flex-col bg-gradient-to-b from-[#4e1424] to-[#2c0913] p-5 text-[#fff7f1]"
            >
              <div className="mb-5 flex items-start justify-between border-b border-white/12 pb-4">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-peach">
                    I.E.P.
                  </span>
                  <p className="mt-1 font-serif text-xl font-medium">María Parado de Bellido</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-peach hover:bg-white/10"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                        active ? 'bg-[#fff9f4] text-[#3c0e1b]' : 'text-[#f8e7df]/85 hover:bg-white/10'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-wine' : 'text-peach/80'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Glass Topbar */}
        <header className="sticky top-0 z-30 border-b border-hairline/90 bg-canvas/85 backdrop-blur-md">
          <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundFX.tick();
                  setMobileMenuOpen(true);
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface text-ink lg:hidden"
                aria-label="Abrir navegación"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <div className="hidden items-center gap-2 text-xs text-ink-muted sm:flex">
                <span className="truncate">{school.name}</span>
                <span className="text-hairline">/</span>
                <strong className="font-semibold text-ink">{SECTION_LABELS[activeSection]}</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Ctrl+K Search Trigger */}
              <button
                type="button"
                onClick={() => {
                  soundFX.open();
                  setPaletteOpen(true);
                }}
                className="group flex h-9 items-center gap-2.5 rounded-xl border border-hairline bg-surface px-3 text-xs text-ink-muted transition-all hover:border-wine/35 hover:text-ink"
              >
                <Search className="h-3.5 w-3.5 text-wine" />
                <span className="hidden md:inline">Buscar estudiante o módulo…</span>
                <kbd className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">
                  Ctrl K
                </kbd>
              </button>

              {/* School Day Pill */}
              <span className="hidden h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-medium text-ink-secondary xl:inline-flex tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-wine" />
                {formatShortDate(school.day)}
              </span>

              {/* Sound Toggle */}
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundOn ? 'Silenciar micro-sonidos' : 'Activar micro-sonidos'}
                aria-label={soundOn ? 'Silenciar micro-sonidos' : 'Activar micro-sonidos'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  soundOn
                    ? 'border-wine/20 bg-wine-soft text-wine hover:bg-wine hover:text-white'
                    : 'border-hairline bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              {/* Refresh Button */}
              <button
                type="button"
                onClick={() => void loadSession(true)}
                disabled={refreshing}
                title="Actualizar datos"
                aria-label="Actualizar datos"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary transition-colors hover:border-wine/30 hover:text-wine disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              {/* Logout */}
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>
        </header>

        {/* Animated Page Canvas */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 sm:px-8">
          <AnimatePresence mode="wait">
            {activeSection === 'inicio' ? (
              <motion.div
                key="admin-home-react"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <AdminHomeScreen
                  school={school}
                  displayName={payload.displayName}
                  refreshToken={refreshToken}
                  onNavigateModule={handleSelectNav}
                />
              </motion.div>
            ) : (
              <motion.div
                key={`bridge-${activeSection}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 pb-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-6 py-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-wine-soft px-2.5 py-0.5 text-[11px] font-semibold text-wine">
                      Siguiente pantalla pendiente de rediseño React
                    </span>
                    <h1 className="mt-1.5 font-serif text-2xl font-medium text-ink">
                      {SECTION_LABELS[activeSection]}
                    </h1>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Esta entrega muestra el nuevo Cascarón + Panel Institucional en React. Mientras migramos esta pantalla, puedes seguir usándola sin interrupciones.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectNav('inicio')}
                      className="rounded-xl border border-hairline bg-tint px-3.5 py-2 text-xs font-semibold text-ink hover:border-wine/30 hover:text-wine"
                    >
                      Volver al Panel nuevo
                    </button>
                    <a
                      href="/workspace-legacy"
                      className="btn-shine-pro inline-flex items-center gap-1.5 rounded-xl bg-wine px-4 py-2 text-xs font-semibold text-white hover:bg-wine-hover"
                    >
                      <span>Abrir vista operativa completa</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        schoolId={school.id}
        onNavigate={(target) => handleSelectNav(target)}
      />
    </div>
  );
}
