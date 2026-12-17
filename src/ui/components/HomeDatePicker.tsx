'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

interface HomeDatePickerProps {
  /** Selected ISO date (YYYY-MM-DD). */
  value: string;
  /** Server's current school day (YYYY-MM-DD); acts as maxDate and "Hoy" anchor. */
  today: string;
  onChange: (nextIsoDate: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const MONTH_SHORT = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];
const WEEKDAYS_MON = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

const fullDateFormatter = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

function parseIso(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y || 2026, month: (m || 1) - 1, day: d || 1 };
}

function toIso(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month, day));
  return dt.toISOString().slice(0, 10);
}

function shiftIsoDays(iso: string, delta: number): string {
  const { year, month, day } = parseIso(iso);
  const dt = new Date(Date.UTC(year, month, day + delta));
  return dt.toISOString().slice(0, 10);
}

function previousWeekday(iso: string): string {
  let cursor = shiftIsoDays(iso, -1);
  for (let i = 0; i < 4; i++) {
    const dow = new Date(cursor + 'T00:00:00Z').getUTCDay();
    if (dow !== 0 && dow !== 6) return cursor;
    cursor = shiftIsoDays(cursor, -1);
  }
  return cursor;
}

function buildMonthGrid(year: number, month: number): Array<{ iso: string; day: number; inMonth: boolean; isWeekend: boolean }> {
  const firstDow = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const leading = (firstDow + 6) % 7; // Monday = 0
  return Array.from({ length: 42 }, (_, idx) => {
    const dt = new Date(Date.UTC(year, month, 1 - leading + idx));
    const dow = dt.getUTCDay();
    return {
      iso: dt.toISOString().slice(0, 10),
      day: dt.getUTCDate(),
      inMonth: dt.getUTCMonth() === month && dt.getUTCFullYear() === year,
      isWeekend: dow === 0 || dow === 6,
    };
  });
}

function formatReadableDate(iso: string): string {
  const raw = fullDateFormatter.format(new Date(iso + 'T00:00:00Z'));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function HomeDatePicker({ value, today, onChange }: HomeDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'days' | 'months'>('days');
  const initial = parseIso(value);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();
  const reducedMotion = useReducedMotion();

  const isToday = value === today;
  const maxParts = parseIso(today);

  useEffect(() => {
    const parsed = parseIso(value);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setMode('days');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setMode('days');
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const lastWeekday = useMemo(() => previousWeekday(today), [today]);
  const sevenDaysAgo = useMemo(() => shiftIsoDays(today, -7), [today]);

  const selectDate = (iso: string) => {
    if (iso > today) return;
    onChange(iso);
    setOpen(false);
    setMode('days');
  };

  const stepMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const canGoNextDay = value < today;
  const canGoNextMonth = viewYear < maxParts.year || (viewYear === maxParts.year && viewMonth < maxParts.month);

  return (
    <div ref={containerRef} className="relative inline-flex flex-wrap items-center gap-2">
      {!isToday && (
        <button
          type="button"
          onClick={() => selectDate(today)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-wine/25 bg-wine-soft px-2.5 text-xs font-semibold text-wine transition-colors hover:bg-wine/15 focus-visible:outline-2 focus-visible:outline-wine"
        >
          <RotateCcw size={13} aria-hidden="true" />
          Volver a hoy
        </button>
      )}

      <div className="inline-flex items-center rounded-[12px] border border-hairline bg-surface p-0.5 shadow-[0_1px_2px_rgba(32,16,20,0.05)]">
        <button
          type="button"
          onClick={() => selectDate(shiftIsoDays(value, -1))}
          aria-label="Día anterior"
          title="Día anterior"
          className="grid size-8 place-items-center rounded-[9px] text-ink-secondary transition-colors hover:bg-wine-soft hover:text-wine focus-visible:outline-2 focus-visible:outline-wine"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-expanded={open}
          aria-controls={popoverId}
          aria-haspopup="dialog"
          onClick={() => {
            setOpen(prev => !prev);
            setMode('days');
          }}
          className="inline-flex min-h-8 items-center gap-2 rounded-[9px] px-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-wine-soft/70 focus-visible:outline-2 focus-visible:outline-wine"
        >
          <CalendarDays size={15} className="shrink-0 text-wine" aria-hidden="true" />
          <time dateTime={value} className="whitespace-nowrap">
            {formatReadableDate(value)}
          </time>
          <span
            className={
              isToday
                ? 'rounded-full bg-[#eaf3ec] px-2 py-0.5 text-[11px] font-semibold text-[#28603f]'
                : 'rounded-full bg-wine-soft px-2 py-0.5 text-[11px] font-semibold text-wine'
            }
          >
            {isToday ? 'Hoy' : 'Histórico'}
          </span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={`shrink-0 text-ink-muted transition-transform duration-200 ${open ? 'rotate-180 text-wine' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={() => canGoNextDay && selectDate(shiftIsoDays(value, 1))}
          disabled={!canGoNextDay}
          aria-label="Día siguiente"
          title="Día siguiente"
          className="grid size-8 place-items-center rounded-[9px] text-ink-secondary transition-colors hover:bg-wine-soft hover:text-wine focus-visible:outline-2 focus-visible:outline-wine disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink-secondary"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id={popoverId}
            role="dialog"
            aria-label="Seleccionar fecha de consulta"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+8px)] z-40 w-[308px] origin-top-right rounded-[16px] border border-hairline bg-surface p-3.5 shadow-[0_14px_36px_-8px_rgba(45,18,26,0.18)]"
          >
            {/* Quick presets */}
            <div className="mb-3 flex flex-wrap gap-1.5 border-b border-hairline pb-3">
              {[
                { label: 'Hoy', iso: today },
                { label: 'Último hábil', iso: lastWeekday },
                { label: 'Hace 7 días', iso: sevenDaysAgo },
              ].map(preset => {
                const active = value === preset.iso;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => selectDate(preset.iso)}
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-wine ${
                      active
                        ? 'bg-wine text-white'
                        : 'bg-subtle text-ink-secondary hover:bg-wine-soft hover:text-wine'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Month/Year header */}
            <div className="mb-2.5 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => (mode === 'days' ? stepMonth(-1) : setViewYear(y => y - 1))}
                aria-label={mode === 'days' ? 'Mes anterior' : 'Año anterior'}
                className="grid size-8 place-items-center rounded-lg text-ink-secondary transition-colors hover:bg-wine-soft hover:text-wine focus-visible:outline-2 focus-visible:outline-wine"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMode(prev => (prev === 'days' ? 'months' : 'days'))}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[13.5px] font-semibold text-ink transition-colors hover:bg-wine-soft hover:text-wine focus-visible:outline-2 focus-visible:outline-wine"
              >
                <span>{mode === 'days' ? `${MONTH_NAMES[viewMonth]} ${viewYear}` : String(viewYear)}</span>
                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`text-ink-muted transition-transform ${mode === 'months' ? 'rotate-180 text-wine' : ''}`}
                />
              </button>

              <button
                type="button"
                disabled={mode === 'days' ? !canGoNextMonth : viewYear >= maxParts.year}
                onClick={() => (mode === 'days' ? stepMonth(1) : setViewYear(y => Math.min(maxParts.year, y + 1)))}
                aria-label={mode === 'days' ? 'Mes siguiente' : 'Año siguiente'}
                className="grid size-8 place-items-center rounded-lg text-ink-secondary transition-colors hover:bg-wine-soft hover:text-wine focus-visible:outline-2 focus-visible:outline-wine disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>

            {mode === 'months' ? (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {MONTH_SHORT.map((label, monthIdx) => {
                  const futureMonth = viewYear > maxParts.year || (viewYear === maxParts.year && monthIdx > maxParts.month);
                  const isCurrentView = monthIdx === viewMonth;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={futureMonth}
                      onClick={() => {
                        setViewMonth(monthIdx);
                        setMode('days');
                      }}
                      className={`min-h-9 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-wine ${
                        isCurrentView
                          ? 'bg-wine text-white'
                          : futureMonth
                            ? 'cursor-not-allowed text-ink-muted/40'
                            : 'text-ink-secondary hover:bg-wine-soft hover:text-wine'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="mb-1 grid grid-cols-7 text-center">
                  {WEEKDAYS_MON.map(dayLabel => (
                    <span key={dayLabel} className="py-1 text-[11px] font-semibold text-ink-muted">
                      {dayLabel}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {cells.map(cell => {
                    const isSelected = cell.iso === value;
                    const isCellToday = cell.iso === today;
                    const isFuture = cell.iso > today;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={isFuture}
                        onClick={() => selectDate(cell.iso)}
                        aria-pressed={isSelected}
                        aria-label={formatReadableDate(cell.iso)}
                        className={`relative grid h-9 place-items-center rounded-lg text-[12.5px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-wine ${
                          isSelected
                            ? 'bg-wine font-semibold text-white shadow-xs'
                            : isFuture
                              ? 'cursor-not-allowed text-ink-muted/30'
                              : !cell.inMonth
                                ? 'text-ink-muted/50 hover:bg-subtle'
                                : cell.isWeekend
                                  ? 'text-ink-muted hover:bg-wine-soft/60 hover:text-wine'
                                  : 'font-medium text-ink hover:bg-wine-soft hover:text-wine'
                        } ${isCellToday && !isSelected ? 'ring-1 ring-inset ring-wine/45 font-semibold text-wine' : ''}`}
                      >
                        {cell.day}
                        {isCellToday && (
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-1 size-1 rounded-full ${isSelected ? 'bg-white' : 'bg-wine'}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <p className="mt-2.5 border-t border-hairline pt-2 text-[11px] text-ink-muted">
              Por defecto se carga el día actual; elige cualquier fecha previa para consultar su historial.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
