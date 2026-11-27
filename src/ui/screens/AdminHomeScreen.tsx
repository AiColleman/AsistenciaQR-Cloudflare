'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  DoorOpen,
  Sun,
  Sunset,
} from 'lucide-react';
import {
  fetchAdminSnapshot,
  getPreviousWeekdays,
  type AdminSnapshot,
  type UnifiedSectionRow,
  type WorkspaceSchool,
} from '@/ui/lib/workspace-api';
import { AnimatedNumber } from '@/ui/components/AnimatedNumber';
import { SectionDrawer } from '@/ui/components/SectionDrawer';

interface AdminHomeScreenProps {
  school: WorkspaceSchool;
  displayName: string;
  refreshToken: number;
  onNavigateModule: (target: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function formatDayFull(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

const GATE_PILL: Record<string, { label: string; dot: string; text: string }> = {
  NOT_STARTED: { label: 'Por abrir', dot: 'bg-[#b9aba3]', text: 'text-ink-muted' },
  OPEN: { label: 'Abierto', dot: 'bg-emerald-500', text: 'text-emerald-800' },
  CLOSING: { label: 'En cierre', dot: 'bg-amber-500', text: 'text-amber-800' },
  CLOSED: { label: 'Cerrado', dot: 'bg-wine', text: 'text-wine' },
  NON_SCHOOL_DAY: { label: 'Sin clases', dot: 'bg-[#c5b9b0]', text: 'text-ink-muted' },
};

const CLASS_PILL: Record<string, { label: string; cls: string }> = {
  PLANNED: { label: 'Pendiente', cls: 'bg-[#f3ece5]/90 text-ink-secondary' },
  OPEN: { label: 'En curso', cls: 'bg-amber-50/95 text-amber-800 ring-1 ring-amber-200/80' },
  CLOSING: { label: 'En cierre', cls: 'bg-amber-50/95 text-amber-800 ring-1 ring-amber-200/80' },
  CLOSED: { label: 'Cerrada', cls: 'bg-emerald-50/95 text-emerald-800 ring-1 ring-emerald-200/80' },
};

export function AdminHomeScreen({
  school,
  displayName,
  refreshToken,
  onNavigateModule,
}: AdminHomeScreenProps) {
  const lastClassDay = useMemo(() => getPreviousWeekdays(school.day, 1)[0] || school.day, [school.day]);

  const [selectedDay, setSelectedDay] = useState<string>(school.day);
  const [shiftFilter, setShiftFilter] = useState<'ALL' | 'MANANA' | 'TARDE'>('ALL');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loadingSnap, setLoadingSnap] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeDrawerSection, setActiveDrawerSection] = useState<UnifiedSectionRow | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingSnap(true);
    setErrorMsg(null);
    fetchAdminSnapshot(school, selectedDay, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setSnapshot(res);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setErrorMsg(err instanceof Error ? err.message : 'No se pudo consultar el estado del día.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSnap(false);
      });
    return () => controller.abort();
  }, [school, selectedDay, refreshToken]);

  const firstName = displayName.split(/\s+/)[0] || displayName;
  const isToday = selectedDay === school.day;

  const gatePct =
    snapshot && snapshot.totalExpected > 0
      ? Math.round((snapshot.totalEntries / snapshot.totalExpected) * 100)
      : 0;
  const classPct =
    snapshot && snapshot.sections.length > 0
      ? Math.round((snapshot.closedClasses / snapshot.sections.length) * 100)
      : 0;

  const attentionCount = snapshot
    ? snapshot.totalIncidents +
      snapshot.reviewClasses +
      snapshot.openPreviousCount +
      snapshot.pendingRequestsCount
    : 0;

  const morningStats = useMemo(() => {
    const rows = (snapshot?.sections || []).filter(
      (s) => s.shiftName.toLowerCase().includes('ma') || s.levelName.toLowerCase().includes('prim')
    );
    return {
      expected: rows.reduce((a, r) => a + r.expected, 0),
      entries: rows.reduce((a, r) => a + r.gateEntries, 0),
    };
  }, [snapshot]);

  const afternoonStats = useMemo(() => {
    const rows = (snapshot?.sections || []).filter(
      (s) => s.shiftName.toLowerCase().includes('tar') || s.levelName.toLowerCase().includes('sec')
    );
    return {
      expected: rows.reduce((a, r) => a + r.expected, 0),
      entries: rows.reduce((a, r) => a + r.gateEntries, 0),
    };
  }, [snapshot]);

  const filteredSections = useMemo(() => {
    const all = snapshot?.sections || [];
    if (shiftFilter === 'MANANA') {
      return all.filter(
        (s) => s.shiftName.toLowerCase().includes('ma') || s.levelName.toLowerCase().includes('prim')
      );
    }
    if (shiftFilter === 'TARDE') {
      return all.filter(
        (s) => s.shiftName.toLowerCase().includes('tar') || s.levelName.toLowerCase().includes('sec')
      );
    }
    return all;
  }, [snapshot, shiftFilter]);

  function handlePointerGlow(e: React.PointerEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  return (
    <div className="mx-auto max-w-[1160px] space-y-7 pb-12">
      {/* ====================================================================
          ZONE 1 — CALM EDITORIAL HEADER + DAY SWITCHER
         ==================================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col justify-between gap-5 pt-2 sm:flex-row sm:items-end"
      >
        <div>
          <h1 className="font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.03em] text-ink sm:text-[36px]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2.5 text-[14px] text-ink-secondary">
            <span>{formatDayFull(selectedDay)}</span>
            {attentionCount > 0 ? (
              <button
                type="button"
                onClick={() => onNavigateModule('supervision')}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-200/90 transition-colors hover:bg-amber-100"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                {attentionCount} {attentionCount === 1 ? 'caso por revisar' : 'casos por revisar'}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/90 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/70">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sin incidencias abiertas
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Luminous Frosted Day Switcher */}
          <div className="glass-control inline-flex rounded-2xl p-1">
            {[
              { id: 'today', label: 'Hoy', day: school.day },
              { id: 'prev', label: 'Último día de clases', day: lastClassDay },
            ].map((opt) => {
              const active = selectedDay === opt.day;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (!active) setSelectedDay(opt.day);
                  }}
                  className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active ? 'text-wine' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-day-glass-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_10px_-2px_rgba(72,18,34,0.14)]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigateModule('puerta')}
            className="btn-shine-pro inline-flex items-center gap-2 rounded-2xl bg-wine px-4 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(122,36,58,0.55)] transition-all hover:bg-wine-hover active:scale-[0.98]"
          >
            <DoorOpen className="h-4 w-4" />
            <span>Abrir Puerta</span>
          </button>
        </div>
      </motion.section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200/90 bg-rose-50/90 px-5 py-3.5 text-sm text-rose-900 backdrop-blur"
        >
          {errorMsg}
        </div>
      )}

      {/* ====================================================================
          ZONE 2 — SINGLE UNIFIED LUMINOUS GLASS PULSE SHEET (PUERTA | AULA)
         ==================================================================== */}
      <motion.section
        aria-label="Estado de Puerta y Aulas"
        onPointerMove={handlePointerGlow}
        initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="glass-sheet spotlight-surface grid grid-cols-1 divide-y divide-wine/10 rounded-[24px] md:grid-cols-2 md:divide-x md:divide-y-0"
      >
        {/* Left Half — Puerta Principal */}
        <div className="flex flex-col justify-between p-7 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-wine-soft text-wine">
                  <DoorOpen className="h-4 w-4" />
                </span>
                Puerta Principal
              </span>
              <span className="font-mono text-xs font-semibold text-wine tabular-nums">
                <AnimatedNumber value={gatePct} suffix="%" />
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-2.5">
              <span className="font-serif text-[48px] font-medium leading-none tracking-[-0.03em] text-ink">
                <AnimatedNumber value={snapshot?.totalEntries ?? 0} />
              </span>
              <span className="text-[15px] text-ink-muted tabular-nums">
                de {snapshot?.totalExpected ?? 0} estudiantes
              </span>
            </div>

            {/* Liquid Progress Rail */}
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-wine/[0.08]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, gatePct)}%` }}
                transition={{ type: 'spring', stiffness: 100, damping: 20 }}
                className="h-full rounded-full bg-gradient-to-r from-wine to-[#b94b63]"
              />
            </div>

            {/* Clean inline shift pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-ink-secondary ring-1 ring-wine/[0.08] tabular-nums">
                <Sun className="h-3.5 w-3.5 text-[#b85332]" />
                Primaria Mañana:
                <strong className="font-mono font-semibold text-ink">
                  {morningStats.entries}/{morningStats.expected}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-ink-secondary ring-1 ring-wine/[0.08] tabular-nums">
                <Sunset className="h-3.5 w-3.5 text-wine" />
                Secundaria Tarde:
                <strong className="font-mono font-semibold text-ink">
                  {afternoonStats.entries}/{afternoonStats.expected}
                </strong>
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onNavigateModule('puerta')}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-wine transition-colors hover:text-wine-hover"
            >
              <span>Ir a Control de Puerta</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </button>

            {isToday && (snapshot?.totalEntries ?? 0) === 0 && (
              <button
                type="button"
                onClick={() => setSelectedDay(lastClassDay)}
                className="text-xs font-medium text-ink-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-wine"
              >
                Ver último día de clases
              </button>
            )}
          </div>
        </div>

        {/* Right Half — Asistencia en Aula */}
        <div className="flex flex-col justify-between p-7 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-peach-soft text-[#9a4626]">
                  <ClipboardCheck className="h-4 w-4" />
                </span>
                Asistencia en Aula
              </span>
              <span className="font-mono text-xs font-semibold text-[#9a4626] tabular-nums">
                <AnimatedNumber value={classPct} suffix="%" />
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-2.5">
              <span className="font-serif text-[48px] font-medium leading-none tracking-[-0.03em] text-ink">
                <AnimatedNumber value={snapshot?.closedClasses ?? 0} />
              </span>
              <span className="text-[15px] text-ink-muted tabular-nums">
                de {snapshot?.sections.length ?? 0} aulas cerradas
              </span>
            </div>

            {/* Liquid Progress Rail */}
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#b85332]/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, classPct)}%` }}
                transition={{ type: 'spring', stiffness: 100, damping: 20, delay: 0.06 }}
                className="h-full rounded-full bg-gradient-to-r from-[#b85332] to-[#e09c7c]"
              />
            </div>

            <p className="mt-5 text-xs leading-relaxed text-ink-secondary">
              {snapshot?.openClasses
                ? `${snapshot.openClasses} aula(s) tomando lista ahora · ${snapshot.pendingClasses} pendiente(s).`
                : snapshot?.pendingClasses
                  ? `${snapshot.pendingClasses} sección(es) pendientes de iniciar. Una lista sin iniciar nunca genera faltas automáticas.`
                  : 'Todas las secciones finalizaron su registro diario de aula.'}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onNavigateModule('aula')}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-wine transition-colors hover:text-wine-hover"
            >
              <span>Abrir Monitor de Aulas</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('supervision')}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-wine"
            >
              <span>Ver reportes y gráficas</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.section>

      {/* ====================================================================
          ZONE 3 — SERENE FROSTED GLASS SECTIONS LIST (CLICK -> DRAWER)
         ==================================================================== */}
      <motion.section
        aria-labelledby="sections-heading"
        initial={{ opacity: 0, y: 16, filter: 'blur(5px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="glass-sheet overflow-hidden rounded-[24px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-wine/[0.08] px-7 py-5">
          <div>
            <h2 id="sections-heading" className="font-serif text-[20px] font-medium tracking-[-0.02em] text-ink">
              Secciones del año lectivo
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Selecciona una sección para revisar el detalle de Puerta y Aula.
            </p>
          </div>

          <div className="glass-control inline-flex rounded-xl p-1">
            {(
              [
                { id: 'ALL', label: 'Todas' },
                { id: 'MANANA', label: 'Primaria · Mañana' },
                { id: 'TARDE', label: 'Secundaria · Tarde' },
              ] as const
            ).map((tab) => {
              const active = shiftFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShiftFilter(tab.id)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-wine' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sections-shift-glass-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-[0_2px_8px_-2px_rgba(72,18,34,0.12)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-wine/[0.06]">
          {loadingSnap ? (
            <div className="space-y-3 p-7">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-2xl bg-white/60" />
              ))}
            </div>
          ) : filteredSections.length === 0 ? (
            <div className="px-7 py-12 text-center text-sm text-ink-muted">
              No hay secciones para el turno seleccionado.
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredSections.map((sec) => {
                const gInfo = GATE_PILL[sec.gateState] || GATE_PILL.NOT_STARTED;
                const cInfo = sec.classReview
                  ? { label: 'En revisión', cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' }
                  : CLASS_PILL[sec.classState] || CLASS_PILL.PLANNED;
                const pct = sec.expected > 0 ? Math.round((sec.gateEntries / sec.expected) * 100) : 0;

                return (
                  <motion.button
                    layout
                    key={sec.sectionId}
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setActiveDrawerSection(sec)}
                    className="group grid w-full grid-cols-1 items-center gap-4 px-7 py-4 text-left transition-colors hover:bg-white/75 sm:grid-cols-[1.35fr_1.15fr_0.9fr_auto]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold text-ink transition-colors group-hover:text-wine">
                        {sec.label}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {sec.shiftName} · {sec.expected} estudiantes
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${gInfo.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${gInfo.dot}`} />
                          Puerta · {gInfo.label}
                        </span>
                        <span className="font-mono font-semibold text-ink tabular-nums">
                          {sec.gateEntries}/{sec.expected}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-wine/[0.08]">
                        <div
                          className="h-full rounded-full bg-wine transition-all duration-300"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col items-start sm:items-end">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cInfo.cls}`}>
                        Aula: {cInfo.label}
                      </span>
                      <span className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        {sec.classState === 'CLOSED'
                          ? `${sec.classPresent} presentes · ${sec.classNotReg} sin registro`
                          : sec.classState === 'PLANNED'
                            ? 'Sin iniciar'
                            : `${sec.classPresent}/${sec.expected}`}
                      </span>
                    </div>

                    <ChevronRight className="hidden h-4 w-4 text-ink-muted/70 transition-transform group-hover:translate-x-1 group-hover:text-wine sm:block" />
                  </motion.button>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </motion.section>

      {/* Frosted Glass Slide-Over Section Drawer */}
      <SectionDrawer
        section={activeDrawerSection}
        dayLabel={formatDayFull(selectedDay)}
        onClose={() => setActiveDrawerSection(null)}
        onOpenModule={(mod) => {
          setActiveDrawerSection(null);
          onNavigateModule(mod);
        }}
      />
    </div>
  );
}
