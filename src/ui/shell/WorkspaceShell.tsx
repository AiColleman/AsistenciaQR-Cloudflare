'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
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
  X,
} from 'lucide-react';
import {
  fetchWorkspace,
  logoutWorkspace,
  type WorkspacePayload,
  type WorkspaceRole,
  type WorkspaceSchool,
} from '@/ui/lib/workspace-api';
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
  inicio: 'Inicio',
  puerta: 'Control de puerta',
  aula: 'Monitor de aulas',
  supervision: 'Supervisión y reportes',
  estudiantes: 'Estudiantes',
  importar: 'Importar padrón',
  carnets: 'Carnets QR',
  familias: 'Apoderados y vínculos',
  estructura: 'Estructura escolar',
  horarios: 'Horarios y calendario',
  personal: 'Personal del colegio',
};

export function WorkspaceShell() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired' | 'forbidden' | 'unavailable' | 'offline'>('loading');
  const [payload, setPayload] = useState<WorkspacePayload | null>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>('inicio');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadSession = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const school: WorkspaceSchool | null = payload?.schools?.[0] ?? null;
  const primaryRole: WorkspaceRole | null = school?.roles?.[0] ?? null;

  useEffect(() => {
    if (status === 'ready' && primaryRole && primaryRole !== 'ADMIN') {
      window.location.replace('/workspace-legacy');
    }
  }, [status, primaryRole]);

  const navItems = useMemo(
    () => [
      { id: 'inicio' as const, label: 'Inicio', icon: LayoutDashboard },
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
    setMobileMenuOpen(false);
    setActiveSection(next as ActiveSection);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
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
        <div className="glass-sheet w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-soft text-wine">
            <RefreshCw className="h-5 w-5 animate-spin" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-medium text-ink">
            Preparando tu espacio
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Verificando sesión institucional…
          </p>
        </div>
      </div>
    );
  }

  if (status !== 'ready' || !payload || !school) {
    return (
      <div className="workspace-ambient-bg flex min-h-screen items-center justify-center p-6">
        <div className="glass-sheet w-full max-w-md rounded-3xl p-8">
          <h1 className="font-serif text-2xl font-medium text-ink">
            {status === 'expired' ? 'Tu sesión ha terminado' : 'No pudimos conectar'}
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            {status === 'expired'
              ? 'Vuelve a iniciar sesión para ingresar a tu espacio.'
              : 'Verifica tu conexión e intenta nuevamente.'}
          </p>
          <div className="mt-6">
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
                onClick={() => void loadSession()}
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
        <p className="text-sm text-ink-secondary">
          Abriendo espacio de {ROLE_LABELS[primaryRole || 'GUARDIAN']}…
        </p>
      </div>
    );
  }

  return (
    <div className="workspace-ambient-bg flex min-h-screen">
      {/* Refined Burgundy Institutional Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-white/10 bg-gradient-to-b from-[#5d182d] via-[#481222] to-[#340b17] px-4 py-7 text-[#fff8f3] shadow-[4px_0_32px_-16px_rgba(52,11,23,0.45)] lg:flex">
        <a
          href="/"
          className="mb-7 block border-b border-white/12 px-2.5 pb-6 transition-opacity hover:opacity-90"
        >
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.2em] text-peach">
            I.E.P.
          </span>
          <span className="mt-1.5 block font-serif text-[22px] font-medium leading-[1.16] tracking-[-0.02em] text-[#fffaf6]">
            María Parado
            <br />
            de Bellido
          </span>
          <span className="mt-2.5 block text-xs text-[#f0d9cf]/70">Asistencia escolar</span>
        </a>

        <nav aria-label="Navegación principal" className="flex-1 space-y-1 overflow-y-auto">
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
                className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                  active
                    ? 'text-[#3c0e1c]'
                    : 'text-[#faece5]/82 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white/95 shadow-[0_8px_22px_-8px_rgba(18,3,8,0.45)]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-wine' : 'text-peach/80'
                  }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-5 border-t border-white/12 pt-4">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.06] px-3 py-2.5 backdrop-blur-sm">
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

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#1e1216]/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-[268px] flex-col bg-gradient-to-b from-[#5d182d] to-[#340b17] p-5 text-[#fff8f3]"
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
                        active ? 'bg-white/95 text-[#3c0e1c]' : 'text-[#faece5]/85 hover:bg-white/10'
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

      {/* Main Luminous Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Glass Topbar (NO sound button, NO clutter) */}
        <header className="glass-topbar sticky top-0 z-30">
          <div className="mx-auto flex h-[62px] max-w-[1224px] items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="glass-control inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink lg:hidden"
                aria-label="Abrir navegación"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <div className="hidden items-center gap-2 text-xs text-ink-muted sm:flex">
                <span className="truncate">{school.name}</span>
                <span className="text-wine/25">/</span>
                <strong className="font-semibold text-ink">{SECTION_LABELS[activeSection]}</strong>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="glass-control flex h-9 items-center gap-2.5 rounded-xl px-3 text-xs text-ink-muted transition-all hover:border-wine/25 hover:bg-white/95 hover:text-ink"
              >
                <Search className="h-3.5 w-3.5 text-wine" />
                <span className="hidden md:inline">Buscar estudiante o módulo…</span>
                <kbd className="rounded-md bg-wine-soft/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-wine">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => void loadSession()}
                disabled={refreshing}
                title="Actualizar"
                aria-label="Actualizar"
                className="glass-control inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:border-wine/25 hover:bg-white/95 hover:text-wine disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="glass-control inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-ink-secondary transition-colors hover:border-rose-200 hover:bg-rose-50/90 hover:text-rose-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 px-5 pt-6 sm:px-8">
          <AnimatePresence mode="wait">
            {activeSection === 'inicio' ? (
              <motion.div
                key="admin-home-glass"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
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
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mx-auto max-w-[1160px] pb-10"
              >
                <div className="glass-sheet flex flex-wrap items-center justify-between gap-4 rounded-[24px] px-7 py-6">
                  <div>
                    <h1 className="font-serif text-2xl font-medium text-ink">
                      {SECTION_LABELS[activeSection]}
                    </h1>
                    <p className="mt-1 text-xs text-ink-muted">
                      Esta pantalla pasará al nuevo diseño React en la siguiente entrega. Puedes usarla completa mientras tanto.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectNav('inicio')}
                      className="glass-control rounded-xl px-3.5 py-2 text-xs font-semibold text-ink hover:text-wine"
                    >
                      Volver a Inicio
                    </button>
                    <a
                      href="/workspace-legacy"
                      className="btn-shine-pro inline-flex items-center gap-1.5 rounded-xl bg-wine px-4 py-2 text-xs font-semibold text-white hover:bg-wine-hover"
                    >
                      <span>Abrir módulo operativo</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        schoolId={school.id}
        onNavigate={(target) => handleSelectNav(target)}
      />
    </div>
  );
}
