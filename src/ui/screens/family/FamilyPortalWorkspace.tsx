'use client';

import { useEffect, useState } from 'react';
import { WorkspaceModuleHost, type PortalView } from '@/ui/components/WorkspaceModuleHost';
import type { WorkspaceSchool } from '@/ui/lib/workspace-api';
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
  const [visitedOtherView, setVisitedOtherView] = useState(view !== 'hoy');
  const showToday = view === 'hoy';

  useEffect(() => {
    if (!showToday) setVisitedOtherView(true);
  }, [showToday]);

  return (
    <>
      {showToday && (
        <PortalTodayScreen schoolId={school.id} studentId={studentId} refreshToken={refreshToken}
          onAccessFailure={onAccessFailure} onPendingBadge={onPendingBadge} onStudentChange={setStudentId} />
      )}
      {(!showToday || visitedOtherView) && (
        <div hidden={showToday}>
          <WorkspaceModuleHost moduleKey="portal" school={school} role="GUARDIAN" portalView={view}
            portalStudentId={studentId} onPortalStudentChange={setStudentId} refreshToken={refreshToken}
            onAccessFailure={onAccessFailure} onNavigatePortal={onNavigate} onPortalPendingBadge={onPendingBadge} />
        </div>
      )}
    </>
  );
}
