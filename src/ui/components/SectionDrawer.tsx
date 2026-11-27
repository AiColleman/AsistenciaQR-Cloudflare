'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ClipboardCheck, DoorOpen, ShieldAlert, X } from 'lucide-react';
import type { UnifiedSectionRow } from '@/ui/lib/workspace-api';
import { soundFX } from '@/ui/lib/sound';

interface SectionDrawerProps {
  section: UnifiedSectionRow | null;
  dayLabel: string;
  onClose: () => void;
  onOpenModule: (module: 'puerta' | 'aula' | 'supervision') => void;
}

const GATE_STATE_TEXT: Record<string, string> = {
  NOT_STARTED: 'Turno por abrir',
  OPEN: 'Ingreso abierto',
  CLOSING: 'En cierre',
  CLOSED: 'Turno cerrado',
  NON_SCHOOL_DAY: 'Día no lectivo',
};

const CLASS_STATE_TEXT: Record<string, string> = {
  PLANNED: 'Pendiente de inicio',
  OPEN: 'Lista en curso',
  CLOSING: 'En revisión de cierre',
  CLOSED: 'Lista finalizada',
};

export function SectionDrawer({ section, dayLabel, onClose, onOpenModule }: SectionDrawerProps) {
  useEffect(() => {
    if (!section) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFX.close();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, onClose]);

  const gatePct =
    section && section.expected > 0
      ? Math.round((section.gateEntries / section.expected) * 100)
      : 0;
  const classPct =
    section && section.expected > 0
      ? Math.round((section.classPresent / section.expected) * 100)
      : 0;

  return (
    <AnimatePresence>
      {section && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              soundFX.close();
              onClose();
            }}
            className="fixed inset-0 bg-[#1e1216]/35 backdrop-blur-[3px]"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Detalle de ${section.label}`}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-hairline bg-surface shadow-[-20px_0_60px_-15px_rgba(30,18,22,0.22)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-wine-soft px-2.5 py-0.5 text-[11px] font-semibold text-wine">
                  {section.levelName} · {section.shiftName}
                </div>
                <h2 className="mt-2 font-serif text-2xl font-medium tracking-tight text-ink">
                  {section.label}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">{dayLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.close();
                  onClose();
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-hairline text-ink-secondary transition-colors hover:border-wine/30 hover:bg-wine-soft hover:text-wine"
                aria-label="Cerrar panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Puerta Block */}
              <div className="rounded-2xl border border-hairline bg-tint p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    <DoorOpen className="h-4 w-4 text-wine" />
                    Control de Puerta
                  </span>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink">
                    {GATE_STATE_TEXT[section.gateState] || section.gateState}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <p className="font-serif text-3xl font-medium text-ink tabular-nums">
                    {section.gateEntries}
                    <span className="ml-1.5 font-sans text-sm font-normal text-ink-muted">
                      / {section.expected} ingresos
                    </span>
                  </p>
                  <span className="font-mono text-sm font-semibold text-wine tabular-nums">
                    {gatePct}%
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-subtle">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, gatePct)}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                    className="h-full rounded-full bg-wine"
                  />
                </div>
                {section.gateIncidents > 0 && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#fdf3e3] px-3 py-2 text-xs font-medium text-[#784a0f]">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    {section.gateIncidents} incidencia(s) registradas en puerta para esta sección.
                  </div>
                )}
              </div>

              {/* Aula Block */}
              <div className="rounded-2xl border border-hairline bg-tint p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    <ClipboardCheck className="h-4 w-4 text-[#b85332]" />
                    Asistencia en Aula
                  </span>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink">
                    {section.classReview
                      ? 'En revisión'
                      : CLASS_STATE_TEXT[section.classState] || section.classState}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <p className="font-serif text-3xl font-medium text-ink tabular-nums">
                    {section.classPresent}
                    <span className="ml-1.5 font-sans text-sm font-normal text-ink-muted">
                      / {section.expected} presentes
                    </span>
                  </p>
                  <span className="font-mono text-sm font-semibold text-[#b85332] tabular-nums">
                    {classPct}%
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-subtle">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, classPct)}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.08 }}
                    className="h-full rounded-full bg-[#c97452]"
                  />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                  {section.classState === 'CLOSED'
                    ? `${section.classNotReg} estudiante(s) sin registro al cierre. En aula no se generan faltas automáticas.`
                    : 'Una lista sin iniciar o en curso permanece pendiente y nunca genera faltas automáticas.'}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-hairline bg-tint px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  soundFX.tick();
                  onOpenModule('supervision');
                }}
                className="btn-shine-pro flex w-full items-center justify-between rounded-xl bg-wine px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-wine-hover"
              >
                <span>Ver detalle completo en Supervisión</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tick();
                    onOpenModule('puerta');
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-wine/30 hover:text-wine"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  Ir a Puerta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tick();
                    onOpenModule('aula');
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-wine/30 hover:text-wine"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Ir a Aulas
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
