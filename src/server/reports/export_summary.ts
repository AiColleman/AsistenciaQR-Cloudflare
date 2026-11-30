import type { AttendanceDetailItem, UntakenClassroomList } from '../contracts/dtos/report.js';
import type { ReportExportPreview, ReportExportSection } from '../contracts/dtos/school_reports.js';

export interface AttendanceReportContent {
  schoolName: string;
  period: { from: string; to: string };
  scope: { sectionLabel?: string | null; studentLabel?: string | null; context: string };
  generatedAt: string;
  generatedByName?: string | null;
  timezone?: string;
  records: AttendanceDetailItem[];
  untakenClassroomLists?: UntakenClassroomList[];
}

export function exportAttendance({ scope, records, untakenClassroomLists }: AttendanceReportContent) {
  const untaken = scope.context === 'GATE' ? [] : untakenClassroomLists ?? [];
  if (scope.context !== 'CLASSROOM' || !untaken.length) return { records, untaken };
  const dates = new Set(untaken.map((list) => list.sectionId + '/' + list.schoolDay));
  return { records: records.filter((item) => item.classroom || !dates.has(item.sectionId + '/' + item.schoolDay)), untaken };
}

const gateLabels: Record<string, string> = {
  ON_TIME: 'A tiempo', LATE: 'Tardanza', UNDETERMINED: 'Sin clasificación',
  NO_ENTRY: 'Sin ingreso', EXEMPT: 'Exento', PENDING: 'Por ingresar',
};
const classroomLabels: Record<string, string> = {
  PRESENT: 'Presente', ABSENT: 'Ausencia histórica', EXEMPT: 'Exento',
  PENDING: 'Pendiente', PENDING_REVIEW: 'En revisión', INVALIDATED: 'Sin registrar',
};

export function exportGateLabel(record: AttendanceDetailItem) {
  return record.gate
    ? gateLabels[record.gate.punctuality] ?? 'Sin clasificación'
    : gateLabels[record.gateMissingState ?? ''] ?? 'Sin registro';
}

export function exportClassroomLabel(record: AttendanceDetailItem) {
  return classroomLabels[record.classroom?.presence ?? ''] ??
    (record.classSessionState === 'CLOSED' ? 'Sin registrar' : 'Pendiente');
}

export function exportClock(timezone: string) {
  const formatter = new Intl.DateTimeFormat('es-PE', {
    timeZone: timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  return (date?: string | null) => date ? formatter.format(new Date(date)) : '';
}

export function buildReportExportPreview(
  content: AttendanceReportContent,
  sections: ReportExportSection[],
  selection: { shiftId?: string; sectionId?: string; studentId?: string },
): ReportExportPreview {
  const { records, untaken } = exportAttendance(content);
  const isGate = content.scope.context === 'GATE';
  const status = isGate ? exportGateLabel : exportClassroomLabel;
  const people = new Set(records.map((record) => record.studentId));
  const rows: ReportExportPreview['rows'] = [];
  if (selection.studentId) {
    const hour = exportClock(content.timezone ?? 'America/Lima');
    const visits = records.map((record) => ({
      day: record.schoolDay,
      label: status(record),
      value: hour(isGate ? record.gate?.recordedAt : record.classroom?.recordedAt) || '—',
    }));
    const missing = untaken.map((list) => ({ day: list.schoolDay, label: 'Lista no tomada', value: '—' }));
    [...visits, ...missing].sort((first, second) => second.day.localeCompare(first.day)).slice(0, 4)
      .forEach((item) => rows.push({ label: item.day.slice(8) + '/' + item.day.slice(5, 7) + ' · ' + item.label, value: item.value }));
  } else if (selection.sectionId) {
    const counts = new Map<string, number>();
    for (const record of records) {
      const label = status(record);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    for (const [label, value] of [...counts].slice(0, 4)) rows.push({ label, value });
  } else {
    const sectionById = new Map(sections.map((section) => [section.id, section]));
    const groups = new Map<string, Set<string>>();
    for (const record of records) {
      const section = sectionById.get(record.sectionId);
      if (!section) continue;
      const label = selection.shiftId ? section.gradeName : section.levelName + ' · ' + section.shiftName;
      const group = groups.get(label) ?? new Set<string>();
      group.add(record.studentId);
      groups.set(label, group);
    }
    for (const [label, group] of [...groups].slice(0, 4)) rows.push({ label, value: group.size });
  }

  return {
    schoolName: content.schoolName, scopeLabel: content.scope.studentLabel ?? content.scope.sectionLabel ?? 'Todo el colegio',
    students: people.size, records: records.length, untakenLists: untaken.length, rows,
  };
}
