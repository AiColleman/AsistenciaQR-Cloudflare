'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import type { PortalDayDetail, PortalOverview } from '@/server/contracts/dtos/portal';
import { workspaceButton, workspaceSurface } from '@/ui/components/WorkspaceDialog';
import { PortalDayAttendance } from './PortalDayAttendance';
import { PortalStudentSelector } from './PortalStudentSelector';
import { calendarDate, capitalize, longDate, PortalOverviewFeedback, usePortalOverview, type PortalOverviewProps } from './PortalOverview';

export interface PortalCalendarSelection {
  month?: string;
  date?: string;
}

interface PortalCalendarProps extends PortalOverviewProps {
  selection: PortalCalendarSelection;
  onSelectionChange: (selection: PortalCalendarSelection) => void;
}

const weekdays = [['Lun', 'Lunes'], ['Mar', 'Martes'], ['Mié', 'Miércoles'], ['Jue', 'Jueves'],
  ['Vie', 'Viernes'], ['Sáb', 'Sábado'], ['Dom', 'Domingo']];
const monthTitle = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const marks = {
  registered: { sign: '✓', label: 'Registrado', color: 'bg-[#e8f3eb] text-[#286141]' },
  pending: { sign: '…', label: 'Pendiente', color: 'bg-[#fbf1dc] text-[#76511b]' },
  missing: { sign: '—', label: 'No registrado', color: 'bg-tint text-ink-secondary' },
  late: { sign: '!', label: 'Tardanza', color: 'bg-wine-soft text-wine' },
  exempt: { sign: 'E', label: 'Exonerado', color: 'bg-tint text-ink-secondary' },
};

type Mark = keyof typeof marks;
type Channel = 'P' | 'A';
type LegendKey = Channel | Exclude<Mark, 'exempt'>;

function statusMark(record: PortalDayDetail['gate'] | PortalDayDetail['classroom']): Mark | null {
  switch (record.state) {
    case 'ENTRY':
    case 'PRESENT':
      return record.punctuality === 'LATE' ? 'late' : 'registered';
    case 'PENDING':
    case 'REQUIRES_REVIEW':
      return 'pending';
    case 'NO_ENTRY':
    case 'ABSENT':
      return 'missing';
    case 'EXEMPT':
      return 'exempt';
    default:
      return null;
  }
}

function calendarMarks(day: PortalDayDetail, school: PortalOverview['school']) {
  if (!day.isSchoolDay || day.isFuture) return [];
  const channels: { channel: Channel; label: string; record: typeof day.gate | typeof day.classroom }[] = [];
  if (school.gateEnabled) channels.push({ channel: 'P', label: 'Puerta', record: day.gate });
  if (school.classEnabled) channels.push({ channel: 'A', label: 'Aula', record: day.classroom });
  return channels.flatMap(({ channel, label, record }) => {
    const mark = statusMark(record);
    return mark ? [{ channel, mark, label: label + ' · ' + record.label }] : [];
  });
}

function dateCaption(day: PortalDayDetail) {
  if (!day.isSchoolDay) return day.holidayName || day.dayTypeLabel;
  return day.isFuture ? 'Próxima jornada' : '';
}

function CalendarDay({ day, school, selected, filter, onClick }: {
  day: PortalDayDetail;
  school: PortalOverview['school'];
  selected: boolean;
  filter: LegendKey | null;
  onClick: () => void;
}) {
  const dayMarks = calendarMarks(day, school);
  const current = day.date === school.today;
  const holiday = !day.isSchoolDay && (Boolean(day.holidayName) || day.dayType === 'HOLIDAY');
  const caption = dateCaption(day);
  const weekend = !day.isSchoolDay && day.dayType === 'WEEKEND';
  const showNote = day.publicNotices.some(note => note.context === 'GATE' ? school.gateEnabled : school.classEnabled);
  const match = dayMarks.some(({ channel, mark }) => filter === mark ||
    (filter === channel && (mark === 'registered' || mark === 'late')));
  const label = [capitalize(longDate.format(calendarDate(day.date))), caption,
    ...dayMarks.map(r => r.label), showNote ? 'Nota del colegio' : ''].filter(Boolean).join(' · ');
  const color = holiday ? 'bg-[#fbf1dc] text-[#76511b] hover:bg-[#f7e8cb]'
    : !day.isSchoolDay ? 'bg-tint text-ink-secondary hover:bg-wine-soft' : 'bg-surface text-ink hover:bg-tint';

  return (
    <button type="button" aria-pressed={selected} aria-current={current ? 'date' : undefined}
      aria-label={label} onClick={onClick}
      className={'relative flex min-h-[72px] min-w-0 flex-col items-start gap-1.5 p-1.5 text-left transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-wine motion-reduce:transition-none sm:px-2.5 sm:py-2 '
        + color + (selected ? ' z-[1] rounded-[7px] ring-2 ring-inset ring-wine' : '')}>
      <span className={'flex w-full flex-wrap items-center justify-between gap-0.5 text-[13px] font-semibold ' + (current ? 'text-wine' : '')}>
        <span>{calendarDate(day.date).getUTCDate()}</span>
        {current && <span className="rounded-full bg-wine-soft px-1.5 py-0.5 text-[9px] text-wine">Hoy</span>}
        {!current && showNote && <FileText size={12} className="text-wine" aria-hidden="true" />}
      </span>
      {caption && !weekend && (
        <span className="text-[10px] leading-tight [overflow-wrap:anywhere] sm:text-[11px]">{caption}</span>
      )}
      {dayMarks.length > 0 && (
        <span aria-hidden="true" className="flex flex-wrap gap-0.5 sm:gap-1">
          {dayMarks.map(({ channel, mark }) => (
            <span key={channel}
              className={'inline-flex min-h-[19px] min-w-6 items-center justify-center whitespace-nowrap rounded-[5px] px-1 text-[9px] font-semibold sm:min-w-8 sm:text-[10px] '
                + (filter && !match ? 'bg-tint text-ink-muted' : marks[mark].color)}>
              {channel} {marks[mark].sign}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}

function MonthGrid({ overview, date, filter, onSelect }: {
  overview: PortalOverview; date: string; filter: LegendKey | null; onSelect: (date: string) => void;
}) {
  const first = calendarDate(overview.month + '-01');
  const leading = (first.getUTCDay() + 6) % 7;
  const previousLast = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 0)).getUTCDate();
  const trailing = (7 - (leading + overview.calendarDays.length) % 7) % 7;
  const adjacentDate = (number: number, key: string) => (
    <span key={key} aria-hidden="true" className="min-h-[72px] bg-[#faf7f4] p-1.5 text-[13px] font-medium text-ink-muted/70 sm:px-2.5 sm:py-2">{number}</span>
  );
  return (
    <>
      <div className="grid grid-cols-7 border-y border-hairline bg-tint py-2 text-center text-[11px] font-semibold text-ink-secondary">
        {weekdays.map(([label, name]) => <span key={name} aria-label={name}>{label}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-px bg-hairline">
        {Array.from({ length: leading }, (_, i) => adjacentDate(previousLast - leading + i + 1, 'before-' + i))}
        {overview.calendarDays.map(day => <CalendarDay key={day.date} day={day} school={overview.school}
          selected={date === day.date} filter={filter} onClick={() => onSelect(day.date)} />)}
        {Array.from({ length: trailing }, (_, i) => adjacentDate(i + 1, 'after-' + i))}
      </div>
    </>
  );
}

function calendarLegend(school: PortalOverview['school']) {
  const items: { key: LegendKey; sign: string; label: string; color: string }[] = [];
  if (school.gateEnabled) items.push({ key: 'P', sign: 'P', label: 'Puerta', color: 'bg-wine-soft text-wine' });
  if (school.classEnabled) items.push({ key: 'A', sign: 'A', label: 'Aula', color: 'bg-wine-soft text-wine' });
  if (items.length > 0) {
    for (const key of ['registered', 'pending', 'missing', 'late'] as const) items.push({ key, ...marks[key] });
  }
  return items;
}

function CalendarMonth({ overview, selection, onSelectionChange, highlight, onHighlightChange }: {
  overview: PortalOverview;
  selection: PortalCalendarSelection;
  onSelectionChange: (selection: PortalCalendarSelection) => void;
  highlight: LegendKey | null;
  onHighlightChange: (highlight: LegendKey | null) => void;
}) {
  const detailRef = useRef<HTMLElement>(null);
  const { month, calendarDays, school } = overview;
  const todayMonth = school.today.slice(0, 7);
  const previous = overview.availableMonths.filter(option => option.ym < month).at(-1);
  const next = overview.availableMonths.find(option => option.ym > month);
  const day = calendarDays.find(item => item.date === selection.date)
    ?? calendarDays.find(item => item.date === school.today)
    ?? [...calendarDays].reverse().find(item => item.isSchoolDay && !item.isFuture)
    ?? calendarDays[0] ?? overview.todayRecord;
  const legend = calendarLegend(school);
  const filter = legend.some(item => item.key === highlight) ? highlight : null;

  const selectDay = (date: string) => {
    onSelectionChange({ ...selection, date });
    if (window.matchMedia('(max-width: 1279px)').matches) {
      detailRef.current?.scrollIntoView({ block: 'nearest' });
    }
  };
  const goToToday = () => onSelectionChange({
    month: month === todayMonth ? selection.month : todayMonth,
    date: school.today,
  });

  return (
    <div className="grid items-start gap-[22px] xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-2">
        <section aria-labelledby="family-calendar-month" className={workspaceSurface}>
          <header className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 sm:px-5 sm:py-3.5">
            <h2 id="family-calendar-month" className="font-serif text-[25px] leading-tight text-ink sm:text-[28px]">
              {capitalize(monthTitle.format(calendarDate(month + '-01')).replace(' de ', ' '))}
            </h2>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button type="button" onClick={goToToday} className={workspaceButton + (day.date === school.today ? ' bg-wine-soft text-wine' : ' text-wine')}>
                Hoy
              </button>
              <button type="button" aria-label="Mes anterior" disabled={!previous} onClick={() => previous && onSelectionChange({ month: previous.ym })}
                className={workspaceButton + ' min-w-9 !px-0'}>
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Mes siguiente" disabled={!next} onClick={() => next && onSelectionChange({ month: next.ym })}
                className={workspaceButton + ' min-w-9 !px-0'}>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </header>
          <MonthGrid overview={overview} date={day.date} filter={filter} onSelect={selectDay} />
        </section>
        {legend.length > 0 && (
          <div role="group" aria-label="Leyenda de asistencia" className={workspaceSurface + ' flex flex-wrap items-center gap-x-2 px-2.5 py-1'}>
            {legend.map(item => (
              <button key={item.key} type="button" aria-pressed={filter === item.key}
                onClick={() => onHighlightChange(filter === item.key ? null : item.key)}
                className={'inline-flex min-h-8 items-center gap-1.5 rounded-md px-1.5 text-[11px] font-medium transition-colors hover:bg-tint focus-visible:outline-2 focus-visible:outline-wine '
                  + (filter === item.key ? 'bg-wine-soft text-wine' : 'text-ink-secondary')}>
                <span aria-hidden="true" className={'grid size-[18px] place-items-center rounded-[5px] text-[10px] font-semibold ' + item.color}>{item.sign}</span>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <aside ref={detailRef} aria-labelledby="family-calendar-detail" className={workspaceSurface + ' flex min-h-[457px] min-w-0 flex-col'}>
        <div aria-live="polite" className="flex-1 p-5">
          <header className="mb-3 border-b border-hairline pb-3">
            <h2 id="family-calendar-detail" className="break-words font-serif text-[24px] leading-tight text-ink">
              {capitalize(longDate.format(calendarDate(day.date)).replace(/ de \d{4}$/, ''))}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">{day.sectionLabel || overview.student.sectionLabel}</p>
          </header>
          <PortalDayAttendance day={day} school={school} calendar />
        </div>
        <div className="border-t border-hairline bg-[#f8efe5] px-4 py-[5px]">
          <Image src="/portal/calendar-attendance.svg" width={246} height={148} alt="" unoptimized className="mx-auto block max-w-full" />
        </div>
      </aside>
    </div>
  );
}

export function PortalCalendarScreen(props: PortalCalendarProps) {
  const { result, retry } = usePortalOverview(props, props.selection.month);
  const [highlight, setHighlight] = useState<LegendKey | null>(null);
  return (
    <div className="mx-auto max-w-[1108px] space-y-6 text-ink">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-[43px] leading-none tracking-tight">Calendario</h1>
        {result?.status === 'ready' && <PortalStudentSelector student={result.overview.student} students={result.students}
          onStudentChange={studentId => { setHighlight(null); props.onStudentChange(studentId); }} person />}
      </header>
      <PortalOverviewFeedback result={result} onRetry={retry} />
      {result?.status === 'ready' && <CalendarMonth overview={result.overview} selection={props.selection}
        onSelectionChange={props.onSelectionChange} highlight={highlight} onHighlightChange={setHighlight} />}
    </div>
  );
}
