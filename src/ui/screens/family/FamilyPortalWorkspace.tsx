'use client';

import { useEffect, useState } from 'react';
import { WorkspaceModuleHost, type PortalView } from '@/ui/components/WorkspaceModuleHost';
import type { WorkspaceSchool } from '@/ui/lib/workspace-api';
import { PortalCalendarScreen, type PortalCalendarSelection } from './PortalCalendarScreen';
import { PortalHistoryScreen } from './PortalHistoryScreen';
import { PortalTodayScreen } from './PortalTodayScreen';

interface FamilyPortalWorkspaceProps {
  school: WorkspaceSchool;
  view: PortalView;
  refreshToken: number;
  onAccessFailure: (status: 'expired' | 'forbidden') => void;
  onNavigate: (view: PortalView) => void;
  onPendingBadge: (count: number) => void;
}

export function FamilyPortalWorkspace({ school, view, refreshToken, onAccessFailure, onNavigate, onPendingBadge }: FamilyPortalWorkspaceProps) {
  const [studentId, setStudentId] = useState(() => school.contexts.find(context => context.role === 'GUARDIAN')?.id ?? '');
  const [calendarSelection, setCalendarSelection] = useState<PortalCalendarSelection>({});
  const [historyMonth, setHistoryMonth] = useState<string>();
  const nativeView = view !== 'perfil';
  const [visitedOtherView, setVisitedOtherView] = useState(!nativeView);

  useEffect(() => {
    if (!nativeView) setVisitedOtherView(true);
  }, [nativeView]);

  return (
    <>
      {view === 'hoy' && (
        <PortalTodayScreen schoolId={school.id} studentId={studentId} refreshToken={refreshToken}
          onAccessFailure={onAccessFailure} onPendingBadge={onPendingBadge} onStudentChange={setStudentId} />
      )}
      {view === 'calendario' && (
        <PortalCalendarScreen schoolId={school.id} studentId={studentId} refreshToken={refreshToken}
          selection={calendarSelection} onSelectionChange={setCalendarSelection}
          onAccessFailure={onAccessFailure} onPendingBadge={onPendingBadge} onStudentChange={setStudentId} />
      )}
      {view === 'historial' && (
        <PortalHistoryScreen schoolId={school.id} studentId={studentId} refreshToken={refreshToken}
          month={historyMonth} onMonthChange={setHistoryMonth}
          onAccessFailure={onAccessFailure} onPendingBadge={onPendingBadge} onStudentChange={setStudentId} />
      )}
      {(!nativeView || visitedOtherView) && (
        <div hidden={nativeView}>
          <WorkspaceModuleHost moduleKey="portal" school={school} role="GUARDIAN" portalView={view}
            portalStudentId={studentId} onPortalStudentChange={setStudentId} refreshToken={refreshToken}
            onAccessFailure={onAccessFailure} onNavigatePortal={onNavigate} onPortalPendingBadge={onPendingBadge} />
        </div>
      )}
    </>
  );
}
