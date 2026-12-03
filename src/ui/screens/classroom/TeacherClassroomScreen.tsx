'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CalendarDays, Check, LockKeyhole, ScanQrCode, UserRound, X } from 'lucide-react';
import type {
  ClassroomBoardSectionItem, ClassroomBoardView, ClassroomSessionDetailView, ClassRosterStudentItem,
} from '@/server/contracts/dtos/classroom';
import { WorkspaceDialog, workspaceButton, workspacePrimary, workspaceQuiet, workspaceSurface } from '@/ui/components/WorkspaceDialog';
import type { WorkspaceAttendanceChannels } from '@/ui/lib/workspace-api';
import { ClassroomScanner } from './ClassroomScanner';
import { privateClassroomPhoto } from './teacher-classroom-api';
import { useTeacherClassroom } from './useTeacherClassroom';

type Classroom = ReturnType<typeof useTeacherClassroom>;
type AttendanceState = ClassRosterStudentItem['attendanceState'];

const statusStyle = {
  PENDING: ['Por registrar', 'bg-[#f9efd9] text-[#76511b]'],
  PRESENT: ['Registrado', 'bg-[#e8f2ea] text-[#286141]'],
  NOT_REGISTERED: ['No registrado', 'bg-subtle text-ink-secondary'],
  REQUIRES_REVIEW: ['En revisión', 'bg-[#f9efd9] text-[#76511b]'],
  HISTORICAL: ['Histórico', 'bg-subtle text-ink-secondary'],
  EXEMPT: ['Exento', 'bg-subtle text-ink-secondary'],
} satisfies Record<AttendanceState, [string, string]>;

function Status({ children, tone = 'bg-subtle text-ink-secondary' }: { children: ReactNode; tone?: string }) {
  return <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ' + tone}>{children}</span>;
}

function sectionName(section: ClassroomBoardSectionItem) {
  const name = section.sectionName.trim();
  const grade = section.gradeName.trim().replace(/\s+grado$/iu, '');
  const group = name.length <= 3 && /^\p{L}+$/u.test(name) ? [grade, name].filter(Boolean).join(' ') : name || grade;
  return [group, section.levelName].filter(Boolean).join(' · ');
}

function schoolDate(day: string) {
  const date = new Date(day + 'T12:00:00-05:00');
  if (!Number.isFinite(date.getTime())) return '';
  const value = date.toLocaleDateString('es-PE', { dateStyle: 'full', timeZone: 'America/Lima' });
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const describedCount = (count: number, unit: string) => count + ' ' + unit + (count === 1 ? '' : 's');

function openingNotice(board: ClassroomBoardView) {
  const opening = board.nextOpeningAt ? new Date(board.nextOpeningAt) : null;
  const message = opening && Number.isFinite(opening.getTime())
    ? 'El próximo turno abre el ' + opening.toLocaleDateString('es-PE', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Lima',
    }) + ' a las ' + opening.toLocaleTimeString('es-PE', {
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Lima',
    }) + '.' : 'No hay listas disponibles en este horario.';
  return [board.calendarInfo.reason, message].filter(Boolean).join(' ');
}

function SectionRows({ board, locked, onStart, onConsult }: {
  board: ClassroomBoardView; locked: boolean;
  onStart: (section: ClassroomBoardSectionItem) => void; onConsult: (id: string) => void;
}) {
  const featured = board.availableSections.find(section => section.canStart) ?? board.availableSections[0];
  const otherSections = [
    ...board.availableSections.filter(section => section.sessionId !== featured?.sessionId),
    ...board.lockedSections,
  ];
  return (
    <section aria-labelledby="classroom-sections" className={workspaceSurface}>
      <h2 id="classroom-sections" className="border-b border-hairline px-5 py-4 font-serif text-[22px]">Secciones de hoy</h2>
      {!board.classEnabled ? (
        <p className="px-5 py-5 text-sm text-ink-secondary">El colegio desactivó el registro de aula.</p>
      ) : (
        <>
          {featured && (
            <div className="flex min-h-[194px] flex-wrap items-center justify-between gap-4 px-5 py-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-serif text-[26px] leading-tight">{sectionName(featured)}</h3>
                  <Status tone={featured.canStart ? 'bg-[#e8f2ea] text-[#286141]' : undefined}>
                    {featured.canStart ? <><Check size={13} aria-hidden="true" />Disponible</> : featured.windowStatus === 'UNCONFIGURED' ? 'Horario sin configurar' : featured.windowStatus === 'BEFORE' ? 'Fuera de horario' : 'Por iniciar'}
                  </Status>
                </div>
                <p className="text-sm text-ink-secondary">
                  {featured.isTutor && 'Tutoría · '}{describedCount(featured.expectedCount, 'estudiante')}
                </p>
                {featured.canStart && (
                  <button type="button" className={workspacePrimary} disabled={locked} onClick={() => onStart(featured)}>Iniciar lista</button>
                )}
              </div>
              <img src="/workspace/cuaderno-asistencia-aula.png" alt="" width={242} height={154} className="h-auto max-w-full" />
            </div>
          )}
          {otherSections.map(section => {
            const expired = section.windowStatus === 'EXPIRED';
            const canConsult = (section.state === 'CLOSED' || expired) && section.isMine;
            const owner = section.state === 'OPEN' && section.ownerName && !expired ? 'A cargo de ' + section.ownerName + ' · ' : '';
            const state = expired ? section.state === 'PLANNED' ? 'No se tomó' : 'No se cerró'
              : section.windowStatus === 'UNCONFIGURED' ? 'Horario sin configurar'
              : section.windowStatus === 'BEFORE' ? 'Fuera de horario'
              : section.state === 'CLOSED' ? 'Lista tomada' : section.state === 'CLOSING'
              ? 'En cierre' : section.state === 'OPEN' ? 'En curso' : section.canStart ? 'Disponible' : 'Por iniciar';
            return (
              <div key={section.sessionId} className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3 hover:bg-tint">
                <div className="min-w-0">
                  <h3 className="wrap-anywhere text-sm font-semibold">{sectionName(section)}</h3>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {section.isTutor && 'Tutoría · '}{owner}
                    {section.state === 'PLANNED'
                      ? describedCount(section.expectedCount, 'estudiante')
                      : section.presentCount + ' de ' + section.expectedCount + ' registrados'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Status tone={section.state === 'CLOSED' ? 'bg-[#e8f2ea] text-[#286141]' : expired || section.state === 'OPEN' || section.state === 'CLOSING' ? 'bg-[#f9efd9] text-[#76511b]' : undefined}>
                    {section.state === 'CLOSED' && <Check size={13} aria-hidden="true" />}{state}
                  </Status>
                  {section.canStart && <button type="button" className={workspaceButton} disabled={locked}
                    onClick={() => onStart(section)}>Iniciar lista</button>}
                  {canConsult && <button type="button" className={workspaceButton} disabled={locked}
                    onClick={() => onConsult(section.sessionId)}>Consultar lista</button>}
                </div>
              </div>
            );
          })}
          {!featured && otherSections.length === 0 && (
            <p className="px-5 py-5 text-sm text-ink-secondary">{openingNotice(board)}</p>
          )}
        </>
      )}
    </section>
  );
}

function AttendanceTable({ detail, classroom, locked }: {
  detail: ClassroomSessionDetailView; classroom: Classroom; locked: boolean;
}) {
  const results = new Map(detail.results.filter(item => item.presence === 'PRESENT').map(item => [item.studentId, item]));
  return (
    <section aria-labelledby="classroom-roster" className={workspaceSurface + ' min-w-0'}>
      <h2 id="classroom-roster" className="px-5 py-3.5 font-serif text-[21px]">Lista de estudiantes</h2>
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-subtle text-xs text-ink-secondary">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Estudiante</th>
            <th scope="col" className="w-[36%] px-2 py-3 font-semibold sm:w-[155px]">Estado</th>
            {classroom.editable && <th scope="col" className="w-[31%] px-2 py-3 text-center font-semibold sm:w-[130px]">Acción</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {detail.roster.map(student => {
            const [label, tone] = statusStyle[student.attendanceState];
            const result = results.get(student.studentId);
            return (
              <tr key={student.studentId} className={'transition-colors hover:bg-wine-soft/60 focus-within:bg-wine-soft/60 ' +
                (classroom.savedId === student.studentId && student.attendanceState === 'PRESENT' ? 'bg-[#edf6ee]' : '')}>
                <th scope="row" className="wrap-anywhere px-4 py-3 font-semibold sm:px-5">{student.displayName}</th>
                <td className="px-2 py-2.5">
                  <Status tone={tone}>{student.attendanceState === 'PRESENT' && <Check size={13} aria-hidden="true" />}{label}</Status>
                </td>
                {classroom.editable && (
                  <td className="px-2 py-1.5 text-center">
                    {student.attendanceState === 'PENDING' && (
                      <button type="button" className={workspaceButton + ' !px-2.5'} disabled={locked}
                        aria-label={'Registrar a ' + student.displayName} onClick={() => classroom.setDialog({ type: 'manual', student })}>Registrar</button>
                    )}
                    {student.attendanceState === 'PRESENT' && result && (
                      <button type="button" className={workspaceQuiet + ' !px-2'} disabled={locked}
                        aria-label={'Rectificar a ' + student.displayName} onClick={() => classroom.setDialog({ type: 'rectify', student, result })}>Rectificar</button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {detail.roster.length === 0 && <p className="px-5 py-4 text-sm text-ink-secondary">La lista está vacía.</p>}
    </section>
  );
}

function ClassroomFeedback({ classroom }: { classroom: Classroom }) {
  if (!classroom.error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e7cfac] bg-[#fbf2e5] px-3.5 py-2.5 text-sm text-[#76511b]">
      <p>{classroom.error}</p>
      {classroom.canRetry
        ? <button type="button" className={workspaceButton} disabled={classroom.busy} onClick={classroom.retry}>Reintentar</button>
        : classroom.stale && <button type="button" className={workspaceButton} disabled={classroom.busy}
          onClick={classroom.refresh}>Actualizar lista</button>}
    </div>
  );
}

function ClassroomOperationDialog({ classroom, schoolId }: { classroom: Classroom; schoolId: string }) {
  const { dialog, preview, busy, canRetry, snapshot } = classroom;
  const [verified, setVerified] = useState(false);
  const [reason, setReason] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const [now, setNow] = useState(Date.now);
  const expiredRefresh = useRef(false);
  const expiresAt = preview?.expiresAt ?? (dialog?.type === 'close' ? dialog.summary.expiresAt : '');
  const expiresTime = Date.parse(expiresAt);
  const seconds = Number.isFinite(expiresTime)
    ? Math.max(0, Math.ceil((expiresTime - now - (snapshot?.clockOffset ?? 0)) / 1000)) : null;

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (preview && seconds === 0 && !busy && !canRetry && !expiredRefresh.current) {
      expiredRefresh.current = true;
      classroom.refresh();
    }
  }, [busy, canRetry, classroom, preview, seconds]);

  const locked = busy || canRetry;
  const cannotDismiss = locked || Boolean(preview && !classroom.editable);
  const cancel = () => {
    if (cannotDismiss) return;
    if (preview) void classroom.cancelPreview();
    else classroom.setDialog(null);
  };
  let heading = '';
  let subtitle: string | undefined;
  let content: ReactNode;
  let label = '';
  let perform: () => void;
  let enabled = true;

  if (preview) {
    const photo = privateClassroomPhoto(preview.student.photoUrl, preview.id, schoolId);
    heading = 'Verificar identidad';
    subtitle = 'Confirma que corresponde al estudiante.';
    content = (
      <div className="rounded-[10px] bg-subtle/60 p-3.5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="grid size-[65px] shrink-0 place-items-center overflow-hidden rounded-xl bg-wine-soft text-wine">
            {photo && preview.photoAvailable && !photoError
              ? <img src={photo} alt="Fotografía privada del estudiante" referrerPolicy="no-referrer"
                onError={() => setPhotoError(true)} className="size-full object-cover" />
              : <UserRound size={27} aria-hidden="true" />}
          </div>
          <div className="min-w-0">
            <p className="wrap-anywhere font-serif text-[22px] leading-tight">{preview.student.displayName}</p>
            <p className="mt-1 text-sm text-ink-secondary">{preview.student.sectionLabel}</p>
          </div>
        </div>
        {seconds !== null && (
          <p className="mt-3 text-xs text-ink-secondary tabular-nums">
            {seconds === 0 ? 'La ficha venció.' : 'Disponible por ' + seconds + ' s'}
          </p>
        )}
      </div>
    );
    label = 'Confirmar asistencia';
    enabled = classroom.editable && seconds !== 0;
    perform = () => void classroom.confirmPreview();
  } else if (dialog?.type === 'start') {
    heading = 'Abrir lista';
    subtitle = 'Confirma que estás con esta sección.';
    content = (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-subtle/60 p-3.5 text-sm">
        <strong>{sectionName(dialog.section)}</strong><span>{describedCount(dialog.section.expectedCount, 'estudiante')}</span>
      </div>
    );
    label = 'Abrir lista';
    enabled = dialog.section.canStart && !classroom.stale;
    perform = () => void classroom.openSection(dialog.section);
  } else if (dialog?.type === 'manual' || dialog?.type === 'rectify') {
    const manual = dialog.type === 'manual';
    heading = manual ? 'Registro manual' : 'Rectificar asistencia';
    subtitle = dialog.student.displayName;
    content = (
      <div className="space-y-3">
        <label className="block space-y-1.5 text-sm font-semibold">
          <span>{manual ? 'Motivo del registro' : 'Motivo de la rectificación'}</span>
          <textarea rows={2} required minLength={manual ? 5 : 10} maxLength={manual ? 500 : 1000} value={reason}
            onChange={event => setReason(event.target.value)} disabled={locked}
            placeholder={manual ? 'Sin carné, por ejemplo' : undefined}
            className="w-full rounded-lg border border-hairline bg-surface p-2.5 font-normal focus-visible:outline-2 focus-visible:outline-wine" />
        </label>
        {manual && (
          <label className="flex items-start gap-2.5 text-sm text-ink-secondary">
            <input type="checkbox" checked={verified} disabled={locked} onChange={event => setVerified(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-wine" />
            Verifiqué la identidad del estudiante.
          </label>
        )}
      </div>
    );
    label = manual ? 'Verificar ficha' : 'Confirmar rectificación';
    enabled = classroom.editable && reason.trim().length >= (manual ? 5 : 10) && (!manual || verified);
    perform = () => dialog.type === 'manual'
      ? void classroom.manual(dialog.student, reason, verified)
      : void classroom.rectify(dialog.result, reason);
  } else if (dialog?.type === 'close') {
    const { summary } = dialog;
    const pending = summary.notRegistered ?? summary.wouldBeAbsent ?? [];
    heading = 'Cerrar lista';
    subtitle = snapshot?.section ? sectionName(snapshot.section) : undefined;
    content = (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-subtle/60 p-3.5 text-sm font-semibold">
          <span className="text-[#286141]">{describedCount(summary.counts.present, 'registrado')}</span>
          <span>{pending.length} por registrar</span>
          {summary.counts.exempt > 0 && <span>{describedCount(summary.counts.exempt, 'exento')}</span>}
        </div>
        {pending.length > 0 && (
          <div>
            <p className="text-sm font-semibold">Quedarán como No registrado</p>
            <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-sm text-ink-secondary">
              {pending.map(person => <li className="wrap-anywhere" key={person.id}>{person.displayName}</li>)}
            </ul>
          </div>
        )}
        {seconds === 0 && <p role="status" className="text-sm text-[#76511b]">El resumen venció. Vuelve a abrirlo para cerrar la lista.</p>}
      </div>
    );
    label = 'Confirmar cierre';
    enabled = classroom.editable && seconds !== 0;
    perform = () => void classroom.close(summary);
  } else return null;

  return (
    <div className="[&>dialog]:max-w-[37.375rem]">
      <WorkspaceDialog title={heading} subtitle={subtitle} onClose={cancel} locked={cannotDismiss} busy={busy}
        actions={<>
          <button type="button" className={workspaceButton} disabled={cannotDismiss} onClick={cancel}>Cancelar</button>
          <button type="button" className={workspacePrimary} disabled={!enabled || locked} onClick={perform}>{label}</button>
        </>}>
        <div className="space-y-3"><ClassroomFeedback classroom={classroom} />{content}</div>
      </WorkspaceDialog>
    </div>
  );
}

export function TeacherClassroomScreen({ schoolId, accountId, refreshToken, onAccessFailure, onChannelsUpdated }: {
  schoolId: string; accountId: string; refreshToken: number;
  onAccessFailure: (status: 'expired' | 'forbidden') => void;
  onChannelsUpdated?: (channels: WorkspaceAttendanceChannels) => void;
}) {
  const classroom = useTeacherClassroom(schoolId, accountId, refreshToken, onAccessFailure);
  const { snapshot, detail, dialog, preview, editable, busy, stale, canRetry, savedId } = classroom;
  const board = snapshot?.board;
  useEffect(() => {
    if (board && !board.classEnabled) {
      onChannelsUpdated?.({ classEnabled: false, gateEnabled: board.gateEnabled, version: board.channelsVersion });
    }
  }, [board, onChannelsUpdated]);
  const [scanSession, setScanSession] = useState<string | null>(null);
  const isScanning = Boolean(editable && detail && scanSession === detail.session.id);
  const section = snapshot?.section;
  const closed = detail?.session.state === 'CLOSED';
  const hasDialog = Boolean(dialog || preview);
  const locked = busy || canRetry || stale || hasDialog;
  const savedCount = detail?.roster.filter(row => row.attendanceState === 'PRESENT').length ?? 0;
  const outstanding = detail?.roster.filter(row => row.attendanceState === (closed ? 'NOT_REGISTERED' : 'PENDING')).length ?? 0;

  return (
    <section className="mx-auto w-full max-w-[1108px] space-y-[18px] pb-12" aria-busy={busy}>
      <header className="flex min-h-[62px] flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wrap-anywhere font-serif text-[32px] leading-tight tracking-[-0.025em] sm:text-[36px]">
            {section ? sectionName(section) : 'Asistencia en aula'}
          </h1>
          {section && <p className="mt-1 text-[13px] text-ink-secondary">Asistencia en aula</p>}
        </div>
        {snapshot?.board.schoolDay && <p className="flex items-center gap-2 text-[13px] text-ink-secondary">
          <CalendarDays size={16} className="text-wine" aria-hidden="true" />{schoolDate(snapshot.board.schoolDay)}
        </p>}
      </header>

      {!hasDialog && <ClassroomFeedback classroom={classroom} />}
      {!snapshot && (busy || !classroom.error) && <p className={workspaceSurface + ' px-5 py-4 text-sm text-ink-secondary'} role="status">Cargando Aula…</p>}
      {snapshot && !detail && <SectionRows board={snapshot.board} locked={locked}
        onStart={choice => classroom.setDialog({ type: 'start', section: choice })} onConsult={classroom.readSection} />}

      {detail && (
        <>
          <div className={workspaceSurface + ' flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-[18px]'}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Status tone={closed ? undefined : 'bg-wine-soft text-wine'}>
                {closed ? 'Lista tomada' : detail.session.windowExpired ? 'No se cerró' : detail.session.qualityStatus === 'REQUIRES_REVIEW' ? 'En revisión' : detail.session.state === 'CLOSING' ? 'En cierre' : 'En curso'}
              </Status>
              <p className="flex items-baseline gap-2 tabular-nums">
                <strong className="font-serif text-[33px] font-medium text-wine">{savedCount}</strong>
                <span className="text-[13px] font-semibold">de {detail.roster.length} registrados</span>
              </p>
              <p className="border-l border-hairline pl-3 text-[13px] text-ink-secondary">{outstanding} {closed ? 'sin registrar' : 'por registrar'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {closed && <button type="button" className={workspaceButton} disabled={locked} onClick={() => classroom.readSection(null)}>
                <ArrowLeft size={16} aria-hidden="true" />Volver a secciones
              </button>}
              {editable && <>
                <button type="button" className={workspaceButton} disabled={locked} aria-pressed={isScanning}
                  onClick={() => setScanSession(isScanning ? null : detail.session.id)}>
                  {isScanning ? <X size={16} aria-hidden="true" /> : <ScanQrCode size={16} aria-hidden="true" />}
                  {isScanning ? 'Ocultar cámara' : 'Escanear carné'}
                </button>
                <button type="button" className={workspacePrimary} disabled={locked} onClick={() => void classroom.prepareClose()}>
                  <LockKeyhole size={16} aria-hidden="true" />Cerrar lista
                </button>
              </>}
            </div>
          </div>

          {savedId && !closed && (
            <p role="status" className="flex items-center gap-2 rounded-lg bg-[#edf6ee] px-3.5 py-2.5 text-sm font-semibold text-[#286141]">
              <Check size={17} aria-hidden="true" />Asistencia guardada
            </p>
          )}
          <div className={isScanning ? 'grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,704fr)_minmax(0,380fr)]' : ''}>
            <AttendanceTable detail={detail} classroom={classroom} locked={locked} />
            {isScanning && <ClassroomScanner key={detail.session.id} blocked={locked} saved={!!savedId} onScan={classroom.scan} />}
          </div>
          {editable && detail.canReleaseEmpty && (
            <button type="button" className={workspaceButton} disabled={locked} onClick={() => void classroom.releaseSection()}>
              Cancelar apertura
            </button>
          )}
        </>
      )}

      {hasDialog && (
        <ClassroomOperationDialog key={preview?.id ?? dialog?.type}
          classroom={classroom} schoolId={schoolId} />
      )}
    </section>
  );
}
