'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  DoorOpen,
  FileSpreadsheet,
  IdCard,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Users,
} from 'lucide-react';
import {
  fetchAdminSnapshot,
  fetchRecentTrend,
  getPreviousWeekdays,
  type AdminSnapshot,
  type DayTrendPoint,
  type UnifiedSectionRow,
  type WorkspaceSchool,
} from '@/ui/lib/workspace-api';
import { soundFX } from '@/ui/lib/sound';
import { SpotlightCard } from '@/ui/components/SpotlightCard';
import { AnimatedNumber } from '@/ui/components/AnimatedNumber';
import { AttendanceChart } from '@/ui/components/AttendanceChart';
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

function formatClock(iso: string, tz: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: tz || 'America/Lima',
  }).format(d);
}

const GATE_PILL: Record<string, { label: string; cls: string }> = {
  NOT_STARTED: { label: 'Por abrir', cls: 'bg-subtle text-ink-secondary' },
  OPEN: { label: 'Abierto', cls: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' },
  CLOSING: { label: 'En cierre', cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' },
  CLOSED: { label: 'Cerrado', cls: 'bg-wine-soft text-wine ring-1 ring-wine/15' },
  NON_SCHOOL_DAY: { label: 'Sin clases', cls: 'bg-subtle text-ink-muted' },
};

const CLASS_PILL: Record<string, { label: string; cls: string }> = {
  PLANNED: { label: 'Pendiente', cls: 'bg-subtle text-ink-secondary' },
  OPEN: { label: 'En curso', cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' },
  CLOSING: { label: 'En cierre', cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' },
  CLOSED: { label: 'Cerrada', cls: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' },
};

export function AdminHomeScreen({
  school,
  displayName,
  refreshToken,
  onNavigateModule,
}: AdminHomeScreenProps) {
  const recentWeekdays = useMemo(() => getPreviousWeekdays(school.day, 6), [school.day]);
  const lastSchoolDay = recentWeekdays[0] || school.day;

  const [selectedDay, setSelectedDay] = useState<string>(school.day);
  const [shiftFilter, setShiftFilter] = useState<'ALL' | 'MANANA' | 'TARDE'>('ALL');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [trend, setTrend] = useState<DayTrendPoint[]>([]);
  const [loadingSnap, setLoadingSnap] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeDrawerSection, setActiveDrawerSection] = useState<UnifiedSectionRow | null>(null);

  // Load selected day snapshot
  useEffect(() => {
    const controller = new AbortController();
    setLoadingSnap(true);
    setErrorMsg(null);
    fetchAdminSnapshot(school, selectedDay, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setSnapshot(res);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setErrorMsg(err instanceof Error ? err.message : 'No se pudo cargar el tablero.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSnap(false);
      });
    return () => controller.abort();
  }, [school, selectedDay, refreshToken]);

  // Load 6-day historical trend once per school / refresh
  useEffect(() => {
    if (!recentWeekdays.length) {
      setLoadingTrend(false);
      return;
    }
    const controller = new AbortController();
    setLoadingTrend(true);
    fetchRecentTrend(school, recentWeekdays, controller.signal)
      .then((pts) => {
        if (!controller.signal.aborted) setTrend(pts);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingTrend(false);
      });
    return () => controller.abort();
  }, [school, recentWeekdays, refreshToken]);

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
    const rows = (snapshot?.sections || []).filter((s) =>
      s.shiftName.toLowerCase().includes('ma') || s.levelName.toLowerCase().includes('prim')
    );
    const expected = rows.reduce((a, r) => a + r.expected, 0);
    const entries = rows.reduce((a, r) => a + r.gateEntries, 0);
    return { count: rows.length, expected, entries };
  }, [snapshot]);

  const afternoonStats = useMemo(() => {
    const rows = (snapshot?.sections || []).filter(
      (s) => s.shiftName.toLowerCase().includes('tar') || s.levelName.toLowerCase().includes('sec')
    );
    const expected = rows.reduce((a, r) => a + r.expected, 0);
    const entries = rows.reduce((a, r) => a + r.gateEntries, 0);
    return { count: rows.length, expected, entries };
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

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, gatePct) / 100);

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Welcome Header + Fluid Day Switcher */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <h1 className="font-serif text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-ink sm:text-[34px]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
            <span>{formatDayFull(selectedDay)}</span>
            <span className="text-hairline">•</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-wine">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]" />
              {isToday ? 'Jornada actual' : 'Jornada histórica consultada'}
            </span>
          </p>
        </div>

        {/* Morphing Segmented Control with shared layoutId */}
        <div className="inline-flex self-start rounded-xl border border-hairline bg-subtle/80 p-1 sm:self-auto">
          {[
            { id: 'today', label: 'Hoy', day: school.day },
            { id: 'prev', label: 'Último día lectivo', day: lastSchoolDay },
          ].map((opt) => {
            const active = selectedDay === opt.day;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (!active) {
                    soundFX.morph();
                    setSelectedDay(opt.day);
                  }
                }}
                className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active ? 'text-wine' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-day-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-surface shadow-[0_2px_6px_rgba(30,21,18,0.08)]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-900"
        >
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ====================================================================
          ROW 1 — ASYMMETRIC FLAGSHIP BENTO GRID
         ==================================================================== */}
      <section
        aria-label="Pulso operativo institucional"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* HERO BENTO CARD — Obsidian Wine Gate Telemetry (6 cols) */}
        <SpotlightCard
          variant="obsidian"
          delay={0.04}
          className="flex flex-col justify-between p-6 lg:col-span-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-peach/25 bg-white/5 px-3 py-1 text-[11px] font-semibold text-peach">
                <DoorOpen className="h-3.5 w-3.5" />
                Control de Puerta Principal
              </span>
              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-serif text-[46px] font-medium leading-none tracking-[-0.03em] text-[#fff8f3]">
                  <AnimatedNumber value={snapshot?.totalEntries ?? 0} />
                </span>
                <span className="text-sm text-[#e7cfc4]/80 tabular-nums">
                  de {snapshot?.totalExpected ?? 0} esperados
                </span>
              </div>
            </div>

            {/* Animated SVG Ring Gauge */}
            <div className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,247,241,0.12)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="#e8b49a"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={{ strokeDashoffset: ringCircumference }}
                  animate={{ strokeDashoffset: ringOffset }}
                  transition={{ type: 'spring', stiffness: 75, damping: 18 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-serif text-xl font-semibold text-[#fff8f3]">
                  <AnimatedNumber value={gatePct} suffix="%" />
                </span>
                <span className="text-[10px] font-medium text-peach/80">ingreso</span>
              </div>
            </div>
          </div>

          {/* Shift Breakdown Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
            <div className="rounded-xl bg-white/[0.04] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-peach">
                <Sun className="h-3.5 w-3.5" />
                Primaria · Mañana
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                {morningStats.entries} / {morningStats.expected}
                <span className="ml-1.5 font-sans text-[11px] font-normal text-white/60">
                  ({morningStats.count} sec.)
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.04] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-peach">
                <Sunset className="h-3.5 w-3.5" />
                Secundaria · Tarde
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                {afternoonStats.entries} / {afternoonStats.expected}
                <span className="ml-1.5 font-sans text-[11px] font-normal text-white/60">
                  ({afternoonStats.count} sec.)
                </span>
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundFX.tick();
                onNavigateModule('puerta');
              }}
              className="btn-shine-pro inline-flex items-center gap-2 rounded-xl bg-peach px-4 py-2.5 text-xs font-semibold text-wine-obsidian transition-transform hover:scale-[1.01] active:scale-[0.99]"
            >
              <span>Abrir Control de Puerta</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {isToday && (snapshot?.totalEntries ?? 0) === 0 && (
              <button
                type="button"
                onClick={() => {
                  soundFX.morph();
                  setSelectedDay(lastSchoolDay);
                }}
                className="text-xs font-medium text-peach/90 underline decoration-peach/40 underline-offset-4 transition-colors hover:text-white"
              >
                Ver jornada cerrada de ayer →
              </button>
            )}
          </div>
        </SpotlightCard>

        {/* CARD 2 — Classroom Pulse (3 cols) */}
        <SpotlightCard delay={0.1} className="flex flex-col justify-between p-6 lg:col-span-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-wine-soft text-wine">
                <ClipboardCheck className="h-4.5 w-4.5" />
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  (snapshot?.closedClasses ?? 0) > 0 &&
                  snapshot?.closedClasses === snapshot?.sections.length
                    ? 'bg-emerald-50 text-emerald-800'
                    : (snapshot?.openClasses ?? 0) > 0
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-subtle text-ink-secondary'
                }`}
              >
                {snapshot && snapshot.closedClasses === snapshot.sections.length && snapshot.sections.length > 0
                  ? 'Completo'
                  : (snapshot?.openClasses ?? 0) > 0
                    ? `${snapshot?.openClasses} en curso`
                    : 'Pendiente'}
              </span>
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Listas en Aula
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-serif text-4xl font-medium tracking-tight text-ink">
                <AnimatedNumber value={snapshot?.closedClasses ?? 0} />
              </span>
              <span className="text-sm text-ink-muted tabular-nums">
                / {snapshot?.sections.length ?? 0} cerradas
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-subtle">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, classPct)}%` }}
                transition={{ type: 'spring', stiffness: 110, damping: 20, delay: 0.12 }}
                className="h-full rounded-full bg-gradient-to-r from-wine to-[#c47553]"
              />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {snapshot?.pendingClasses ?? 0} sección(es) sin iniciar. Pendiente nunca genera falta automática.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.tick();
              onNavigateModule('aula');
            }}
            className="group mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-wine transition-colors hover:text-wine-hover"
          >
            <span>Abrir Monitor de Aulas</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </SpotlightCard>

        {/* CARD 3 — Attention & Alerts (3 cols) */}
        <SpotlightCard
          variant={attentionCount > 0 ? 'warm' : 'surface'}
          delay={0.16}
          className="flex flex-col justify-between p-6 lg:col-span-3"
        >
          <div>
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                  attentionCount > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {attentionCount > 0 ? (
                  <AlertTriangle className="h-4.5 w-4.5" />
                ) : (
                  <CheckCircle2 className="h-4.5 w-4.5" />
                )}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  attentionCount > 0
                    ? 'bg-amber-100/80 text-amber-900'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {attentionCount > 0 ? 'Requiere revisión' : 'Sin alertas'}
              </span>
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Atención institucional
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-serif text-4xl font-medium tracking-tight text-ink">
                <AnimatedNumber value={attentionCount} />
              </span>
              <span className="text-xs text-ink-muted">
                {attentionCount === 1 ? 'caso abierto' : 'casos abiertos'}
              </span>
            </div>

            <dl className="mt-4 space-y-1.5 border-t border-hairline pt-3 text-xs">
              <div className="flex justify-between text-ink-secondary">
                <dt>Incidencias puerta</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {snapshot?.totalIncidents ?? 0}
                </dd>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <dt>Solicitudes / revisiones</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {(snapshot?.pendingRequestsCount ?? 0) +
                    (snapshot?.reviewClasses ?? 0) +
                    (snapshot?.openPreviousCount ?? 0)}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.tick();
              onNavigateModule('supervision');
            }}
            className="group mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-wine transition-colors hover:text-wine-hover"
          >
            <span>Ir a Supervisión y Reportes</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </SpotlightCard>
      </section>

      {/* ====================================================================
          ROW 2 — INTERACTIVE 6-DAY TREND CHART + LIVE GATE FEED
         ==================================================================== */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SpotlightCard delay={0.18} className="p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-medium tracking-tight text-ink">
                Pulso de las últimas jornadas lectivas
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Comparativa real e independiente entre ingreso en Puerta y presencia en Aula.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
              <Sparkles className="h-3 w-3 text-wine" />
              Interactivo
            </span>
          </div>

          <AttendanceChart
            points={trend}
            activeDay={selectedDay}
            loading={loadingTrend}
            onSelectDay={(day) => setSelectedDay(day)}
          />
        </SpotlightCard>

        <SpotlightCard delay={0.22} className="flex flex-col p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-medium tracking-tight text-ink">
                Actividad reciente en puerta
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isToday ? 'Confirmaciones verificadas de hoy' : `Últimos ingresos del ${selectedDay}`}
              </p>
            </div>
            <Clock className="h-4 w-4 text-wine" />
          </div>

          {loadingSnap ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-11 animate-pulse rounded-xl bg-subtle/80" />
              ))}
            </div>
          ) : snapshot && snapshot.recent.length > 0 ? (
            <ul className="divide-y divide-hairline/80">
              {snapshot.recent.slice(0, 5).map((item, idx) => (
                <motion.li
                  key={`${item.studentName}-${item.arrivalAt}-${idx}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.studentName}</p>
                    <p className="text-xs text-ink-muted">{item.section}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-wine-soft px-2.5 py-1 font-mono text-xs font-semibold text-wine tabular-nums">
                    {formatClock(item.arrivalAt, snapshot.timezone)}
                  </span>
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-hairline bg-tint px-5 py-7 text-center">
              <DoorOpen className="h-7 w-7 text-wine/60" />
              <p className="mt-2.5 text-sm font-medium text-ink">
                La puerta de hoy todavía no registra ingresos
              </p>
              <p className="mt-1 max-w-[280px] text-xs text-ink-muted">
                Puedes abrir el turno de hoy o cambiar al último día lectivo para explorar el historial cerrado.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.morph();
                    setSelectedDay(lastSchoolDay);
                  }}
                  className="rounded-xl bg-wine px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-wine-hover"
                >
                  Ver último día lectivo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tick();
                    onNavigateModule('puerta');
                  }}
                  className="rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-wine/30 hover:text-wine"
                >
                  Abrir puerta hoy
                </button>
              </div>
            </div>
          )}
        </SpotlightCard>
      </section>

      {/* ====================================================================
          ROW 3 — LIVE SECTIONS BOARD (CLICK ANY ROW -> SLIDE-OVER DRAWER) + QUICK ACCESS
         ==================================================================== */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SpotlightCard delay={0.26} className="overflow-hidden lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 py-4">
            <div>
              <h2 className="font-serif text-lg font-medium tracking-tight text-ink">
                Secciones del año lectivo
              </h2>
              <p className="text-xs text-ink-muted">
                Haz clic en cualquier sección para abrir su ficha detallada lateral.
              </p>
            </div>

            {/* Shift Filter Pills with layoutId */}
            <div className="inline-flex rounded-xl bg-subtle/80 p-1">
              {(
                [
                  { id: 'ALL', label: 'Todas' },
                  { id: 'MANANA', label: 'Mañana' },
                  { id: 'TARDE', label: 'Tarde' },
                ] as const
              ).map((tab) => {
                const active = shiftFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      soundFX.tick();
                      setShiftFilter(tab.id);
                    }}
                    className={`relative rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                      active ? 'text-wine' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="shift-filter-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-surface shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-hairline/75">
            {loadingSnap ? (
              <div className="space-y-3 p-6">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-subtle/75" />
                ))}
              </div>
            ) : filteredSections.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-ink-muted">
                No hay secciones para el filtro seleccionado.
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {filteredSections.map((sec) => {
                  const gPill = GATE_PILL[sec.gateState] || GATE_PILL.NOT_STARTED;
                  const cPill = sec.classReview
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
                      onClick={() => {
                        soundFX.open();
                        setActiveDrawerSection(sec);
                      }}
                      className="group grid w-full grid-cols-1 items-center gap-3 px-6 py-3.5 text-left transition-colors hover:bg-tint sm:grid-cols-[1.2fr_1fr_0.9fr_auto]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-wine">
                          {sec.label}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {sec.shiftName} · {sec.expected} estudiantes
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${gPill.cls}`}>
                            {gPill.label}
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {sec.gateEntries}/{sec.expected}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-wine transition-all duration-300"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col items-start sm:items-end">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cPill.cls}`}>
                          Aula: {cPill.label}
                        </span>
                        <span className="mt-1 text-[11px] text-ink-muted tabular-nums">
                          {sec.classState === 'CLOSED'
                            ? `${sec.classPresent} pres. · ${sec.classNotReg} s/r`
                            : sec.classState === 'PLANNED'
                              ? 'Sin iniciar'
                              : `${sec.classPresent}/${sec.expected}`}
                        </span>
                      </div>

                      <ChevronRight className="hidden h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-wine sm:block" />
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </SpotlightCard>

        {/* Quick Operational Actions Rail */}
        <SpotlightCard delay={0.3} className="flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <h2 className="font-serif text-lg font-medium tracking-tight text-ink">
              Operación rápida
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Accesos directos a las tareas clave del colegio.
            </p>

            <div className="mt-4 space-y-2">
              {[
                {
                  id: 'importar',
                  title: 'Importar padrón Excel',
                  desc: 'Autodetección, muestras y secciones',
                  icon: <FileSpreadsheet className="h-4 w-4" />,
                },
                {
                  id: 'carnets',
                  title: 'Carnets y QR institucionales',
                  desc: 'Emisión, descarga y control por versión',
                  icon: <IdCard className="h-4 w-4" />,
                },
                {
                  id: 'familias',
                  title: 'Apoderados y vínculos',
                  desc: 'Volantes QR, Excel y portal familiar',
                  icon: <Users className="h-4 w-4" />,
                },
                {
                  id: 'supervision',
                  title: 'Reportes y discrepancias',
                  desc: 'Exportación y seguimiento diario',
                  icon: <ShieldCheck className="h-4 w-4" />,
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundFX.tick();
                    onNavigateModule(item.id);
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl border border-hairline/80 bg-tint/70 px-3.5 py-3 text-left transition-all hover:border-wine/30 hover:bg-surface hover:shadow-[0_6px_20px_-12px_rgba(122,36,58,0.25)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-wine-soft text-wine transition-colors group-hover:bg-wine group-hover:text-white">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{item.title}</span>
                    <span className="block truncate text-xs text-ink-muted">{item.desc}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-wine" />
                </button>
              ))}
            </div>
          </div>

          <p className="mt-5 border-t border-hairline pt-3.5 text-[11px] leading-relaxed text-ink-muted">
            Puerta y Aula operan de forma independiente. Usa <span className="font-mono font-semibold text-ink">Ctrl+K</span> para buscar cualquier estudiante al instante.
          </p>
        </SpotlightCard>
      </section>

      {/* Slide-over Section Inspector Drawer */}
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
