'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronRight, ClipboardCheck, Clock, DoorOpen, RefreshCw } from 'lucide-react';
import type { PortalDayDetail, PortalLinkedStudent, PortalOverview, PortalProfile } from '@/server/contracts/dtos/portal';
import { WorkspaceDialog, workspaceButton, workspaceSurface } from '@/ui/components/WorkspaceDialog';

interface PortalTodayProps {
  schoolId: string;
  studentId: string;
  refreshToken: number;
  onStudentChange: (studentId: string) => void;
  onPendingBadge: (count: number) => void;
  onAccessFailure: (status: 'expired' | 'forbidden') => void;
}

type TodayResult =
  | { status: 'ready'; students: PortalLinkedStudent[]; overview: PortalOverview }
  | { status: 'empty'; today: string; support: string | null }
  | { status: 'error'; message: string };

class PortalRequestError extends Error {
  constructor(readonly status: number) {
    super('No se pudo consultar el Portal familiar.');
  }
}

async function readPortal<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal, credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new PortalRequestError(response.status);
  return response.json();
}

const calendarDate = (date: string) => new Date(date + 'T00:00:00Z');
const longDate = new Intl.DateTimeFormat('es-PE', { dateStyle: 'full', timeZone: 'UTC' });
const weekRange = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('es-PE', { weekday: 'short', timeZone: 'UTC' });
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function StudentLabel({ student }: { student: Pick<PortalLinkedStudent, 'fullName' | 'sectionLabel'> }) {
  const initials = student.fullName.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  return (
    <>
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-wine-soft text-xs font-semibold text-wine">{initials}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block break-words text-sm font-semibold text-ink">{student.fullName}</span>
        {student.sectionLabel && <span className="mt-0.5 block break-words text-xs text-ink-muted">{student.sectionLabel}</span>}
      </span>
    </>
  );
}

const tone = {
  good: 'bg-[#e8f3eb] text-[#286141]',
  pending: 'bg-[#fbf1dc] text-[#76511b]',
  neutral: 'bg-tint text-ink-secondary',
};

function AttendanceRow({ label, detail, state, appearance }: {
  label: 'Puerta' | 'Aula'; detail?: string; state: string; appearance: keyof typeof tone;
}) {
  const Icon = label === 'Puerta' ? DoorOpen : ClipboardCheck;
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
      <span className={'grid size-10 shrink-0 place-items-center rounded-[10px] text-wine ' + (label === 'Puerta' ? 'bg-wine-soft' : 'bg-tint')}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-ink">{label}</div>
        {detail && <p className="mt-1 text-[13px] leading-snug text-ink-secondary">{detail}</p>}
      </div>
      <span className={'inline-flex max-w-[45%] shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ' + tone[appearance]}>
        {appearance === 'good' && <Check size={14} aria-hidden="true" className="shrink-0" />}
        {appearance === 'pending' && <Clock size={14} aria-hidden="true" className="shrink-0" />}
        {state}
      </span>
    </div>
  );
}

function Attendance({ day, school }: { day: PortalDayDetail; school: PortalOverview['school'] }) {
  const { gate, classroom } = day;
  const showGate = school.gateEnabled && gate.state !== 'DISABLED';
  const showClass = school.classEnabled && classroom.state !== 'DISABLED';
  if (!day.isSchoolDay) {
    return (
      <div className="flex items-center gap-3 text-sm font-medium text-ink">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tint text-wine"><CalendarDays size={18} aria-hidden="true" /></span>
        {day.holidayName ? 'Sin clases por feriado' : day.dayTypeLabel}
      </div>
    );
  }
  if (!showGate && !showClass) {
    return <p className="text-sm text-ink-muted">El colegio no tiene controles de asistencia habilitados.</p>;
  }
  if (day.isFuture) return <p className="text-sm text-ink-muted">Los registros aparecerán cuando se realice la jornada.</p>;

  const entered = gate.state === 'ENTRY';
  const gateState = entered
    ? gate.punctuality === 'ON_TIME' ? 'A tiempo' : gate.punctuality === 'LATE' ? 'Tardanza' : 'Registrado'
    : gate.state === 'PENDING' ? 'Pendiente' : gate.label;
  const gateDetail = entered && gate.localTime
    ? 'Ingresó a ' + (/^0?1:/.test(gate.localTime) ? 'la ' : 'las ') + gate.localTime
    : gate.state === 'PENDING' ? gate.label : gate.state === 'NO_ENTRY' ? 'Jornada cerrada' : undefined;
  const gateTone = entered ? gate.punctuality === 'LATE' ? 'pending' : 'good'
    : gate.state === 'PENDING' || gate.state === 'REQUIRES_REVIEW' ? 'pending' : 'neutral';

  const classState = classroom.state === 'PENDING' ? 'Pendiente' : classroom.label;
  const classDetail = classroom.state === 'PENDING' ? classroom.label
    : classroom.state === 'ABSENT' ? 'Lista cerrada' : classroom.localTime ?? undefined;
  const classTone = classroom.state === 'PENDING' || classroom.state === 'REQUIRES_REVIEW' || classroom.punctuality === 'LATE' ? 'pending'
    : classroom.state === 'PRESENT' ? 'good' : 'neutral';
  const notices = day.publicNotices.filter(notice => notice.context === 'GATE' ? showGate : showClass);
  return (
    <>
      <div className="divide-y divide-hairline">
        {showGate && <AttendanceRow label="Puerta" state={gateState} detail={gateDetail} appearance={gateTone} />}
        {showClass && <AttendanceRow label="Aula" state={classState} detail={classDetail} appearance={classTone} />}
      </div>
      {notices.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-hairline pt-3 text-[13px] text-ink-secondary">
          {notices.map((notice, index) => (
            <li key={notice.context + ':' + notice.appliedAt + ':' + index}>
              <span className="font-semibold">{notice.context === 'GATE' ? 'Puerta' : 'Aula'}</span>
              {' · ' + notice.title}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SchoolWeek({ days, today, onSelect }: { days: PortalDayDetail[]; today: string; onSelect: (day: PortalDayDetail) => void }) {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return null;
  return (
    <section aria-labelledby="portal-week-title" className={workspaceSurface + ' p-4 sm:p-5'}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="portal-week-title" className="font-serif text-[27px] leading-none text-ink">Esta semana</h2>
        <p className="text-[13px] font-medium text-ink-muted">{weekRange.formatRange(calendarDate(first.date), calendarDate(last.date))}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4 xl:grid-cols-7">
        {days.map(day => {
          const date = calendarDate(day.date);
          const current = day.date === today;
          const holiday = !day.isSchoolDay && day.dayType === 'HOLIDAY';
          const description = holiday ? day.holidayName ?? day.dayTypeLabel
            : current && day.isSchoolDay ? 'Hoy'
              : day.isSchoolDay ? day.isFuture ? 'Próxima jornada' : 'Día de clases' : day.dayTypeLabel;
          const color = holiday ? 'border-[#ead9b9] bg-[#fbf1dc] text-[#76511b] hover:bg-[#f7e8cb]'
            : current ? 'border-wine bg-wine-soft text-wine hover:bg-[#f1e0e5]'
              : day.isSchoolDay ? 'border-hairline bg-surface text-ink hover:bg-tint' : 'border-hairline bg-tint text-ink-secondary hover:bg-wine-soft';
          return (
            <button key={day.date} type="button" aria-haspopup="dialog" aria-current={current ? 'date' : undefined}
              aria-label={capitalize(longDate.format(date)) + ' · ' + description} onClick={() => onSelect(day)}
              className={'flex min-h-[116px] min-w-0 flex-col items-start rounded-[11px] border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine motion-reduce:transition-none ' + color + (current ? ' ring-1 ring-inset ring-wine' : '')}>
              <span className="flex w-full items-center justify-between gap-1 text-xs font-semibold">
                {capitalize(weekday.format(date))}
                {holiday && <ChevronRight size={14} aria-hidden="true" className="shrink-0" />}
              </span>
              <span className="my-1 font-serif text-[32px] leading-none">{date.getUTCDate()}</span>
              <span className="mt-2 break-words text-xs font-medium leading-tight">{description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function PortalTodayScreen({ schoolId, studentId, refreshToken, onStudentChange, onPendingBadge, onAccessFailure }: PortalTodayProps) {
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{ key: string; result: TodayResult } | null>(null);
  const [dialog, setDialog] = useState<'student' | PortalDayDetail | null>(null);
  const requestKey = schoolId + ':' + studentId + ':' + refreshToken + ':' + retry;
  const result = response?.key === requestKey ? response.result : null;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const publish = (result: TodayResult) => { if (!signal.aborted) setResponse({ key: requestKey, result }); };
    setDialog(null);
    onPendingBadge(0);

    void (async () => {
      let profileRead = false;
      try {
        const query = new URLSearchParams({ schoolId }).toString();
        const profile = await readPortal<PortalProfile>('/api/v1/portal/profile?' + query, signal);
        if (signal.aborted) return;
        if (profile.school.id !== schoolId) throw new Error('Portal school mismatch');
        profileRead = true;
        const selected = profile.students.find(student => student.id === studentId) ?? profile.students[0];
        if (!selected) {
          publish({ status: 'empty', today: profile.school.today, support: profile.school.supportContact });
          return;
        }
        const overview = await readPortal<PortalOverview>('/api/v1/portal/students/' + encodeURIComponent(selected.id) + '/overview?' + query, signal);
        if (signal.aborted) return;
        if (overview.student.id !== selected.id || overview.school.id !== schoolId) throw new Error('Portal overview scope mismatch');
        publish({ status: 'ready', students: profile.students, overview });
        onPendingBadge(overview.school.classEnabled ? overview.monthSummary.pendingCount : 0);
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof PortalRequestError && error.status === 401) {
          onAccessFailure('expired');
          return;
        }
        if (error instanceof PortalRequestError && error.status === 403) {
          if (!profileRead) onAccessFailure('forbidden');
          else publish({ status: 'error', message: 'El vínculo con este estudiante ya no está vigente.' });
          return;
        }
        publish({ status: 'error', message: 'No pudimos cargar la asistencia. Vuelve a intentar.' });
      }
    })();
    return () => controller.abort();
  }, [schoolId, studentId, requestKey, onAccessFailure, onPendingBadge]);

  const overview = result?.status === 'ready' ? result.overview : null;
  const today = overview?.school.today ?? (result?.status === 'empty' ? result.today : null);
  const canSelect = result?.status === 'ready' && result.students.length > 1;
  const closeDialog = () => setDialog(null);
  const queryTime = overview && new Intl.DateTimeFormat('es-PE', {
    hour: 'numeric', minute: '2-digit', timeZone: overview.school.timezone,
  }).format(new Date(overview.computedAt));

  return (
    <div className="mx-auto max-w-[1108px] space-y-6 text-ink">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-[45px] leading-none tracking-tight">Hoy</h1>
          {today && <p className="mt-3 text-sm font-medium text-ink-muted">{capitalize(longDate.format(calendarDate(today)))}</p>}
        </div>
        {overview && (canSelect ? (
          <button type="button" aria-haspopup="dialog" onClick={() => setDialog('student')}
            aria-label={'Cambiar estudiante · ' + overview.student.fullName}
            className="flex min-h-[62px] w-full max-w-[312px] items-center gap-3 rounded-xl border border-hairline bg-surface px-3 py-2 hover:border-wine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine sm:w-[312px]">
            <StudentLabel student={overview.student} /><ChevronDown size={19} className="shrink-0 text-wine" aria-hidden="true" />
          </button>
        ) : (
          <div className="flex min-h-[62px] w-full max-w-[312px] items-center gap-3 rounded-xl border border-hairline bg-surface px-3 py-2 sm:w-[312px]">
            <StudentLabel student={overview.student} />
          </div>
        ))}
      </header>
      {!result && (
        <div role="status" className={workspaceSurface + ' flex items-center gap-2 p-6 text-sm text-ink-muted'}>
          <RefreshCw size={16} className="motion-safe:animate-spin text-wine" aria-hidden="true" /> Cargando asistencia…
        </div>
      )}
      {result?.status === 'empty' && (
        <div className={workspaceSurface + ' space-y-1 p-6'}>
          <p className="text-sm font-semibold">No hay estudiantes vinculados.</p>
          <p className="text-sm text-ink-muted">Consulta con el colegio para verificar tu vínculo.</p>
          {result.support && <p className="break-words text-sm text-ink-secondary">{result.support}</p>}
        </div>
      )}
      {result?.status === 'error' && (
        <div role="alert" className={workspaceSurface + ' flex flex-wrap items-center gap-3 p-6 text-sm'}>
          <p>{result.message}</p>
          <button type="button" className={workspaceButton} onClick={() => setRetry(value => value + 1)}>Reintentar</button>
        </div>
      )}
      {overview && (
        <>
          <section aria-labelledby="portal-attendance-title" className={workspaceSurface + ' grid items-center gap-5 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_246px] md:gap-9'}>
            <div className="min-w-0">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="portal-attendance-title" className="font-serif text-[30px] leading-none">Asistencia</h2>
                <p className="text-xs text-ink-muted">Última consulta · {queryTime}</p>
              </div>
              <Attendance day={overview.todayRecord} school={overview.school} />
            </div>
            <Image src="/portal/calendar-today.svg" width={246} height={184} alt="" unoptimized className="mx-auto block max-w-full md:mx-0" />
          </section>
          <SchoolWeek days={overview.weekStrip} today={overview.school.today} onSelect={setDialog} />
        </>
      )}
      {result?.status === 'ready' && dialog === 'student' && (
        <WorkspaceDialog compact title="Elegir estudiante" onClose={closeDialog}>
          <div className="space-y-2">
            {result.students.map(student => {
              const selected = student.id === result.overview.student.id;
              return (
                <button key={student.id} type="button" aria-pressed={selected}
                  onClick={() => { closeDialog(); if (!selected) onStudentChange(student.id); }}
                  className={'flex min-h-[58px] w-full items-center gap-3 rounded-[10px] border px-3 py-2 transition-colors hover:bg-wine-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine ' + (selected ? 'border-wine bg-wine-soft' : 'border-hairline bg-surface')}>
                  <StudentLabel student={student} />
                  {selected ? <Check size={18} className="shrink-0 text-wine" aria-hidden="true" />
                    : <ChevronRight size={18} className="shrink-0 text-ink-muted" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </WorkspaceDialog>
      )}
      {overview && dialog && dialog !== 'student' && (
        <WorkspaceDialog compact title={dialog.holidayName ?? 'Asistencia del día'}
          subtitle={capitalize(longDate.format(calendarDate(dialog.date)))} onClose={closeDialog}>
          {dialog.isHistoricalSection && <p className="mb-3 text-sm text-ink-secondary">{dialog.sectionLabel}</p>}
          <Attendance day={dialog} school={overview.school} />
        </WorkspaceDialog>
      )}
    </div>
  );
}
