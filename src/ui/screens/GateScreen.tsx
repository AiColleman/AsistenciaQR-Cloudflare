'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  DoorOpen,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  SwitchCamera,
  X,
} from 'lucide-react';
import type { WorkspaceRole, WorkspaceSchool } from '@/ui/lib/workspace-api';
import { soundFX } from '@/ui/lib/sound';
import { workspaceButton } from '@/ui/components/WorkspaceDialog';
import { GateOperatorConsole, GateOperatorVerification, type GatePunctuality } from './gate/GateOperatorConsole';

/* -------------------------------------------------------------------------- */
/* Types matching /api/v1/gate/* contracts                                    */
/* -------------------------------------------------------------------------- */

interface GateScheduleInfo {
  openTime?: string;
  lateFrom?: string;
  closeTime?: string;
}

interface GateDaySummary {
  id: string;
  schoolId: string;
  schoolDay: string;
  shiftId: string;
  state: 'OPEN' | 'CLOSED' | 'CANCELLED';
  qualityStatus?: 'NORMAL' | 'REQUIRES_REVIEW' | 'CONTINGENCY';
  totalExpected: number;
  totalExempt: number;
  entriesCount?: number;
  openedAt?: string;
  closedAt?: string | null;
  version?: number;
}

interface GateShiftItem {
  id: string;
  name: string;
  levelName: string;
  isSchoolDay: boolean;
  dayReason?: string | null;
  schedule?: GateScheduleInfo | null;
  gateDay?: GateDaySummary | null;
}

interface GatePointItem {
  id: string;
  name: string;
  code: string;
}

interface ActiveScanContext {
  id: string;
  gatePointId: string;
  gateDayId: string;
  active: boolean;
}

interface ActiveScanPreview {
  id: string;
  targetId: string;
  student: {
    id: string;
    code: string;
    displayName: string;
    sectionLabel: string;
    photoUrl: string | null;
  };
  observedAt: string;
  expiresAt: string;
  punctualityMode?: string;
  suggestedPunctuality: 'ON_TIME' | 'LATE' | 'UNDETERMINED' | null;
  photoAvailable: boolean;
  version: number;
}

interface GateConsoleContextResponse {
  schoolDay: string;
  serverNow?: string;
  isAdmin: boolean;
  channels?: {
    gateEnabled: boolean;
    classEnabled: boolean;
    version: number;
  };
  gatePoints: GatePointItem[];
  shifts: GateShiftItem[];
  activeContext: ActiveScanContext | null;
  activePreview: ActiveScanPreview | null;
}

interface GateRosterItem {
  studentId: string;
  code: string;
  displayName: string;
  sectionLabel: string;
  status: 'ENTRY' | 'NO_ENTRY' | 'EXEMPT';
  punctuality: 'ON_TIME' | 'LATE' | 'UNDETERMINED' | null;
  method: 'QR' | 'MANUAL' | 'EXCEPTIONAL' | 'CONTINGENCY' | null;
  arrivalTime: string | null;
  exempt: boolean;
  exemptionReason: string | null;
}

interface GateEntriesResponse {
  gateDay: GateDaySummary;
  metrics: {
    expected: number;
    entries: number;
    onTime: number;
    late: number;
    noEntry: number;
    exempt: number;
  };
  items: GateRosterItem[];
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

export interface GateScreenProps {
  school: WorkspaceSchool;
  role: WorkspaceRole;
  refreshToken: number;
  onAccessFailure: (status: 'expired' | 'forbidden') => void;
  onChannelsUpdated?: (channels: { gateEnabled?: boolean; classEnabled?: boolean }) => void;
}

type StatusTab = 'ALL_ENTRIES' | 'MISSING' | 'LATE' | 'EXEMPT';
type ListViewMode = 'ORDER' | 'GRADES';

const MANUAL_REASONS = [
  { short: 'Olvidó carnet', full: 'Olvidó el carnet físico en domicilio' },
  { short: 'QR dañado', full: 'Código QR deteriorado o ilegible por cámara' },
  { short: 'En trámite', full: 'Reposición de carnet en trámite administrativo' },
] as const;

const EASE_POP: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function newUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function isSafePreviewPhotoUrl(url: string | null | undefined, expectedSchoolId: string): url is string {
  if (typeof url !== 'string' || !url || typeof window === 'undefined') return false;
  try {
    const parsed = new URL(url, window.location.origin);
    return (
      parsed.origin === window.location.origin &&
      /^\/api\/v1\/gate\/previews\/[0-9a-f-]{36}\/photo$/i.test(parsed.pathname) &&
      parsed.searchParams.get('schoolId') === expectedSchoolId
    );
  } catch {
    return false;
  }
}

function formatLimaTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return d.toISOString().slice(11, 19);
  }
}

function formatShortTime(hhmmss: string | null | undefined): string {
  return typeof hhmmss === 'string' && hhmmss.length >= 5 ? hhmmss.slice(0, 5) : '—';
}

/** Convierte "Mendoza Salas, Lucía" a "Lucía Mendoza Salas" para lectura fluida */
function formatNaturalName(displayName: string): string {
  const parts = displayName.split(',');
  if (parts.length === 2) {
    return `${parts[1].trim()} ${parts[0].trim()}`.trim();
  }
  return displayName.trim();
}

function getInitials(displayName: string): string {
  const natural = formatNaturalName(displayName);
  return natural
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

/** Separa `3.° Grado "B"` o `1.° Primaria · A` en { gradeLabel, sectionShort, cleanFull } */
function parseSectionParts(rawLabel: string): {
  gradeLabel: string;
  sectionShort: string;
  cleanFull: string;
  gradeOrder: number;
} {
  const trimmed = (rawLabel || '').trim();
  const quoteMatch = trimmed.match(/^(.*?)\s*["«]([^"»]+)["»]$/);
  let gradeLabel = trimmed;
  let sectionShort = 'Única';

  if (quoteMatch) {
    gradeLabel = quoteMatch[1].trim();
    sectionShort = quoteMatch[2].trim();
  } else if (trimmed.includes('·')) {
    const segs = trimmed.split('·').map((s) => s.trim()).filter(Boolean);
    if (segs.length >= 2) {
      sectionShort = segs[segs.length - 1].replace(/^Sección\s+/i, '');
      gradeLabel = segs.slice(0, -1).join(' · ');
    }
  } else {
    const tailMatch = trimmed.match(/^(.*\S)\s+([A-Z])$/);
    if (tailMatch) {
      gradeLabel = tailMatch[1].trim();
      sectionShort = tailMatch[2].trim();
    }
  }

  // Deduplicate repeated grade tokens if present
  gradeLabel = gradeLabel.replace(/\s+/g, ' ').trim() || 'Sin grado';
  const cleanFull = sectionShort === 'Única' ? gradeLabel : `${gradeLabel} · Sección ${sectionShort}`;

  const numMatch = gradeLabel.match(/(\d+)/);
  const num = numMatch ? parseInt(numMatch[1], 10) : 99;
  const isSec = /secundaria/i.test(gradeLabel) ? 100 : /inicial/i.test(gradeLabel) ? 0 : 10;
  return {
    gradeLabel,
    sectionShort,
    cleanFull,
    gradeOrder: isSec + num,
  };
}

function matchesMultiTerm(query: string, target: string): boolean {
  const hay = target.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((t) => hay.includes(t));
}

function methodLabel(method: GateRosterItem['method']): string {
  if (method === 'QR') return 'QR en puerta';
  if (method === 'MANUAL') return 'Manual';
  if (method === 'EXCEPTIONAL') return 'Excepción';
  if (method === 'CONTINGENCY') return 'Contingencia';
  return '—';
}

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function GateScreen({
  school,
  role,
  refreshToken,
  onAccessFailure,
  onChannelsUpdated,
}: GateScreenProps) {
  const gateOperator = role === 'CONTROL_STAFF';
  const previewRequestInFlight = useRef(false);
  const entriesRequestVersion = useRef(0);
  const cameraRequestVersion = useRef(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [schoolDay, setSchoolDay] = useState('');
  const [isAdmin, setIsAdmin] = useState(role === 'ADMIN');
  const [channels, setChannels] = useState({ gateEnabled: true, classEnabled: true, version: 1 });
  const [gatePoints, setGatePoints] = useState<GatePointItem[]>([]);
  const [shifts, setShifts] = useState<GateShiftItem[]>([]);
  const [selectedPointId, setSelectedPointId] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [activeContext, setActiveContext] = useState<ActiveScanContext | null>(null);
  const [activePreview, setActivePreview] = useState<ActiveScanPreview | null>(null);
  const [photoBroken, setPhotoBroken] = useState(false);

  // Roster & metrics for the active shift's gateDay
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [gateDayDetail, setGateDayDetail] = useState<GateDaySummary | null>(null);
  const [metrics, setMetrics] = useState({
    expected: 0,
    entries: 0,
    onTime: 0,
    late: 0,
    noEntry: 0,
    exempt: 0,
  });
  const [rosterItems, setRosterItems] = useState<GateRosterItem[]>([]);

  // Universal Omni-Bar state (Proposal C + 21st CommandMenu keyboard pattern)
  const [omniQuery, setOmniQuery] = useState('');
  const [omniActiveIdx, setOmniActiveIdx] = useState(0);
  const [manualReasonIdx, setManualReasonIdx] = useState(0);
  const omniInputRef = useRef<HTMLInputElement | null>(null);

  // Scalable List & Grade Accordion state (Figma 57:122)
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL_ENTRIES');
  const [viewMode, setViewMode] = useState<ListViewMode>('ORDER');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('ALL');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('ALL');
  const [expandedGrades, setExpandedGrades] = useState<Record<string, boolean>>({});

  // Camera Optical Sheet state (Desktop optional + Mobile primary for CONTROL_STAFF)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraLive, setCameraLive] = useState(false);
  const [hwTokenInput, setHwTokenInput] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const lastOperatorQr = useRef<string | null>(null);
  const cameraAutoOpenBlocked = useRef(false);
  const resumeCameraAfterConfirmation = useRef<{ gateDayId: string; version: number } | null>(null);

  // Modals / Popovers: Close Shift, Post-Close Exception, Admin Channel Settings
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [excStudentCode, setExcStudentCode] = useState('');
  const [excDeclaredTime, setExcDeclaredTime] = useState('08:15');
  const [excReason, setExcReason] = useState('');
  const [channelsMenuOpen, setChannelsMenuOpen] = useState(false);

  // Live Feedback, Sticky Idempotency-Key & Server Clock
  const [banner, setBanner] = useState<{
    tone: 'warning' | 'success' | 'neutral';
    title: string;
    desc?: string;
    retryConfirm?: boolean;
  } | null>(null);
  const [confirmedStamp, setConfirmedStamp] = useState<{
    studentId: string;
    gateDayId: string | undefined;
    punctuality: GatePunctuality;
    name: string;
    section: string;
    time: string;
    late: boolean;
  } | null>(null);
  const pendingConfirmKeyRef = useRef<string | null>(null);
  const serverOffsetMsRef = useRef<number>(0);
  const onAccessFailureRef = useRef(onAccessFailure);
  const onChannelsUpdatedRef = useRef(onChannelsUpdated);
  const schoolChannelsRef = useRef({
    gateEnabled: school.gateEnabled !== false,
    classEnabled: school.classEnabled !== false,
  });
  useEffect(() => {
    onAccessFailureRef.current = onAccessFailure;
    onChannelsUpdatedRef.current = onChannelsUpdated;
    schoolChannelsRef.current = {
      gateEnabled: school.gateEnabled !== false,
      classEnabled: school.classEnabled !== false,
    };
  }, [onAccessFailure, onChannelsUpdated, school.gateEnabled, school.classEnabled]);
  const [serverClockStr, setServerClockStr] = useState('');
  const [previewRemainingSec, setPreviewRemainingSec] = useState(30);

  // Initialize native BarcodeDetector if browser supports it
  useEffect(() => {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        const Ctor = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => BarcodeDetectorLike })
          .BarcodeDetector;
        detectorRef.current = new Ctor({ formats: ['qr_code'] });
      } catch {
        detectorRef.current = null;
      }
    }
  }, []);

  // Tick server clock every second
  useEffect(() => {
    const updateClock = () => {
      const nowIso = new Date(Date.now() + serverOffsetMsRef.current).toISOString();
      setServerClockStr(formatLimaTime(nowIso));
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Authenticated Gate API helper with Idempotency-Key                       */
  /* ------------------------------------------------------------------------ */

  const gateApi = useCallback(
    async <T,>(
      pathSuffix: string,
      opts: { method?: 'GET' | 'POST'; body?: unknown; idempotencyKey?: string } = {}
    ): Promise<T> => {
      const method = opts.method || 'GET';
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (method !== 'GET') {
        headers['Content-Type'] = 'application/json';
        headers['Idempotency-Key'] = opts.idempotencyKey || newUuid();
      }
      let res: Response;
      try {
        res = await fetch(`/api/v1/gate${pathSuffix}`, {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          headers,
          ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
        });
      } catch {
        throw Object.assign(
          new Error('No pudimos conectar con el servidor institucional. Verifica tu red e inténtalo de nuevo.'),
          { kind: 'network', retryable: true }
        );
      }

      let payload: Record<string, unknown> | null = null;
      try {
        payload = (await res.json()) as Record<string, unknown>;
      } catch {
        payload = null;
      }

      if (res.status === 401) {
        onAccessFailureRef.current('expired');
        throw Object.assign(new Error('Sesión vencida.'), { status: 401, retryable: false });
      }

      if (!res.ok) {
        const errObj = (payload?.error || {}) as { message?: string; code?: string; retryable?: boolean };
        const isTransientStatus = res.status >= 500 || res.status === 429 || res.status === 408;
        throw Object.assign(new Error(errObj.message || 'No se pudo completar la operación en puerta.'), {
          status: res.status,
          code: errObj.code || 'ERROR',
          retryable: typeof errObj.retryable === 'boolean' ? errObj.retryable : isTransientStatus,
        });
      }

      return payload as T;
    },
    []
  );

  /* ------------------------------------------------------------------------ */
  /* Load Gate Context & Shift Entries                                        */
  /* ------------------------------------------------------------------------ */

  const loadEntries = useCallback(
    async (gateDayId: string, silent = false) => {
      const requestVersion = ++entriesRequestVersion.current;
      if (!gateDayId) {
        setGateDayDetail(null);
        setRosterItems([]);
        setMetrics({ expected: 0, entries: 0, onTime: 0, late: 0, noEntry: 0, exempt: 0 });
        return;
      }
      if (!silent) setEntriesLoading(true);
      try {
        const res = await gateApi<GateEntriesResponse>(
          `/entries?schoolId=${encodeURIComponent(school.id)}&gateDayId=${encodeURIComponent(gateDayId)}`
        );
        if (gateOperator && requestVersion !== entriesRequestVersion.current) return;
        setGateDayDetail(res.gateDay);
        setMetrics(res.metrics);
        setRosterItems(Array.isArray(res.items) ? res.items : []);
      } catch (err) {
        if (gateOperator) {
          if (requestVersion !== entriesRequestVersion.current) return;
          if ((err as { status?: number }).status === 403) {
            setGateDayDetail(null);
            setRosterItems([]);
            setActivePreview(null);
            setConfirmedStamp(null);
            onAccessFailureRef.current('forbidden');
            return;
          }
        }
        if (!silent) {
          const e = err as Error;
          setBanner({ tone: 'warning', title: 'No se pudo cargar la nómina del turno', desc: e.message });
        }
      } finally {
        if (gateOperator ? requestVersion === entriesRequestVersion.current : !silent) setEntriesLoading(false);
      }
    },
    [gateApi, gateOperator, school.id]
  );

  const loadContext = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await gateApi<GateConsoleContextResponse>(
          `/context?schoolId=${encodeURIComponent(school.id)}`
        );
        setSchoolDay(data.schoolDay || '');
        if (data.serverNow) {
          const parsed = Date.parse(data.serverNow);
          if (Number.isFinite(parsed)) {
            serverOffsetMsRef.current = parsed - Date.now();
          }
        }
        setIsAdmin(Boolean(data.isAdmin));
        if (data.channels) {
          const nextCh = {
            gateEnabled: data.channels.gateEnabled !== false,
            classEnabled: data.channels.classEnabled !== false,
            version: Number(data.channels.version || 1),
          };
          setChannels(nextCh);
          if (
            nextCh.gateEnabled !== schoolChannelsRef.current.gateEnabled ||
            nextCh.classEnabled !== schoolChannelsRef.current.classEnabled
          ) {
            onChannelsUpdatedRef.current?.(nextCh);
          }
        }
        const pts = Array.isArray(data.gatePoints) ? data.gatePoints : [];
        const shs = Array.isArray(data.shifts) ? data.shifts : [];
        setGatePoints(pts);
        setShifts(shs);
        setActiveContext(data.activeContext || null);
        if (data.activePreview) {
          setActivePreview(data.activePreview);
          setPhotoBroken(false);
        }

        setSelectedPointId((prev) => {
          if (data.activeContext?.gatePointId) return data.activeContext.gatePointId;
          if (prev && pts.some((p) => p.id === prev)) return prev;
          return pts[0]?.id || '';
        });

        let resolvedShiftId = '';
        setSelectedShiftId((prev) => {
          if (data.activeContext?.gateDayId) {
            const matched = shs.find((s) => s.gateDay?.id === data.activeContext?.gateDayId);
            if (matched) {
              resolvedShiftId = matched.id;
              return matched.id;
            }
          }
          if (prev && shs.some((s) => s.id === prev)) {
            resolvedShiftId = prev;
            return prev;
          }
          const openShift = shs.find((s) => s.gateDay?.state === 'OPEN') || shs[0];
          resolvedShiftId = openShift?.id || '';
          return resolvedShiftId;
        });

        const targetShift =
          shs.find((s) => s.id === resolvedShiftId) || shs.find((s) => s.gateDay?.state === 'OPEN') || shs[0];
        if (targetShift?.gateDay?.id) {
          await loadEntries(targetShift.gateDay.id, silent);
        } else {
          setGateDayDetail(null);
          setRosterItems([]);
          setMetrics({ expected: 0, entries: 0, onTime: 0, late: 0, noEntry: 0, exempt: 0 });
        }
      } catch (err) {
        const e = err as Error & { status?: number };
        if (e.status === 403 && !silent) {
          onAccessFailureRef.current('forbidden');
          return;
        }
        if (!silent) {
          setBanner({
            tone: 'warning',
            title: 'No pudimos sincronizar Control de puerta',
            desc: e.message,
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [gateApi, loadEntries, school.id]
  );

  useEffect(() => {
    void loadContext(false);
  }, [loadContext, refreshToken]);

  const currentShift = useMemo(
    () => shifts.find((s) => s.id === selectedShiftId) || shifts[0] || null,
    [shifts, selectedShiftId]
  );
  const currentGateDay = gateDayDetail?.shiftId === currentShift?.id ? gateDayDetail : currentShift?.gateDay || null;

  // Reload entries whenever user switches shift pill
  const handleSelectShift = async (shiftId: string) => {
    if (shiftId === selectedShiftId) return;
    soundFX.tick();
    entriesRequestVersion.current += 1;
    setSelectedShiftId(shiftId);
    setSelectedGradeFilter('ALL');
    setSelectedSectionFilter('ALL');
    setBanner(null);
    const nextShift = shifts.find((s) => s.id === shiftId);
    if (nextShift?.gateDay?.id) {
      await loadEntries(nextShift.gateDay.id, false);
    } else {
      setGateDayDetail(null);
      setRosterItems([]);
      setMetrics({ expected: 0, entries: 0, onTime: 0, late: 0, noEntry: 0, exempt: 0 });
    }
  };

  // Live background sync every 8s while shift is OPEN and no frozen preview is awaiting confirmation
  useEffect(() => {
    if (!currentGateDay || currentGateDay.state !== 'OPEN' || activePreview) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !busy) {
        void loadEntries(currentGateDay.id, true);
      }
    }, 8000);
    return () => window.clearInterval(id);
  }, [currentGateDay, activePreview, busy, loadEntries]);

  /* ------------------------------------------------------------------------ */
  /* 30-Second Frozen Preview Countdown                                       */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!activePreview) return;
    const tick = () => {
      const nowServer = Date.now() + serverOffsetMsRef.current;
      const expMs = Date.parse(activePreview.expiresAt);
      const rem = Math.ceil((expMs - nowServer) / 1000);
      if (rem <= 0) {
        if (busy || pendingConfirmKeyRef.current) {
          setPreviewRemainingSec(0);
          return;
        }
        setActivePreview(null);
        setBanner({
          tone: 'neutral',
          title: 'La verificación de 30 segundos expiró sin confirmarse',
          desc: 'No se guardó ningún ingreso. Vuelve a seleccionar al estudiante o escanear su carnet.',
        });
        return;
      }
      setPreviewRemainingSec(Math.min(30, Math.max(0, rem)));
    };
    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
  }, [activePreview, busy]);

  /* ------------------------------------------------------------------------ */
  /* Ensure Active ScanContext (Seamless for Desktop Manual OR Live Camera)   */
  /* ------------------------------------------------------------------------ */

  const ensureScanContext = useCallback(
    async (mode: 'MANUAL_DESKTOP' | 'CAMERA'): Promise<ActiveScanContext> => {
      if (!currentGateDay || currentGateDay.state !== 'OPEN') {
        throw new Error('Primero debes abrir el turno de puerta actual.');
      }
      const pointId = selectedPointId || gatePoints[0]?.id;
      if (!pointId) {
        throw new Error('No hay puntos de ingreso activos configurados en Estructura escolar.');
      }

      if (
        activeContext &&
        activeContext.active &&
        activeContext.gateDayId === currentGateDay.id &&
        activeContext.gatePointId === pointId
      ) {
        return activeContext;
      }

      const ctx = await gateApi<ActiveScanContext>(
        `/scan-contexts?schoolId=${encodeURIComponent(school.id)}`,
        {
          method: 'POST',
          body: {
            gatePointId: pointId,
            gateDayId: currentGateDay.id,
            cameraGranted: true,
            deviceInfo: {
              inputMode: mode === 'CAMERA' ? 'CAMERA' : 'HARDWARE_SCANNER',
              hasCamera: mode === 'CAMERA',
            },
          },
        }
      );
      setActiveContext(ctx);
      return ctx;
    },
    [activeContext, currentGateDay, gateApi, gatePoints, school.id, selectedPointId]
  );

  /* ------------------------------------------------------------------------ */
  /* Camera Stream Management & QR Scan Loop                                  */
  /* ------------------------------------------------------------------------ */

  const stopCameraStream = useCallback(() => {
    cameraRequestVersion.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraLive(false);
  }, []);

  const attachCameraVideo = useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;
    if (video && streamRef.current) video.srcObject = streamRef.current;
  }, []);


  useEffect(() => {
    if (gateOperator && cameraOpen && (!channels.gateEnabled || currentGateDay?.state !== 'OPEN')) {
      stopCameraStream();
      setCameraOpen(false);
    }
  }, [cameraOpen, channels.gateEnabled, currentGateDay?.state, gateOperator, stopCameraStream]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const submitQrToken = useCallback(
    async (rawToken: string, mode: 'CAMERA' | 'MANUAL_DESKTOP' = 'CAMERA') => {
      const clean = rawToken.trim();
      if (busy || clean.length < 16 || activePreview || previewRequestInFlight.current) return;
      previewRequestInFlight.current = true;
      if (gateOperator) lastOperatorQr.current = clean;
      setBusy(true);
      setBanner(null);
      try {
        const ctx = await ensureScanContext(mode);
        const pv = await gateApi<ActiveScanPreview>(
          `/qr-previews?schoolId=${encodeURIComponent(school.id)}`,
          {
            method: 'POST',
            body: {
              scanContextId: ctx.id,
              token: clean,
            },
          }
        );
        pendingConfirmKeyRef.current = null;
        setPhotoBroken(false);
        setActivePreview(pv);
        soundFX.open();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(35);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        const e = err as Error & { code?: string };
        soundFX.alert();
        const codeTitles: Record<string, string> = {
          QR_REVOKED: 'Carnet QR revocado o reemplazado',
          QR_INVALID: 'Credencial QR no activa',
          WRONG_SHIFT: 'El estudiante pertenece a otro turno escolar',
          ALREADY_REGISTERED: 'Este estudiante ya tiene ingreso confirmado hoy',
          PENDING_SCAN_PREVIEW: 'Ya hay una ficha congelada pendiente de confirmar',
          SESSION_CLOSED: 'El turno de puerta ya fue cerrado',
        };
        setBanner({
          tone: e.code === 'ALREADY_REGISTERED' ? 'neutral' : 'warning',
          title: (e.code && codeTitles[e.code]) || 'Lectura rechazada por el servidor',
          desc: e.message,
        });
      } finally {
        previewRequestInFlight.current = false;
        setBusy(false);
      }
    },
    [activePreview, busy, ensureScanContext, gateApi, gateOperator, school.id]
  );

  const startCameraStream = useCallback(
    async (nextFacing: 'environment' | 'user' = facingMode) => {
      if (!currentGateDay || currentGateDay.state !== 'OPEN') {
        setBanner({
          tone: 'warning',
          title: 'Turno no abierto',
          desc: 'Abre primero el turno escolar antes de activar la cámara lectora.',
        });
        return;
      }
      stopCameraStream();
      const requestVersion = cameraRequestVersion.current;
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (gateOperator) {
          cameraAutoOpenBlocked.current = true;
          setCameraOpen(false);
        }
        setBanner({
          tone: 'warning',
          title: 'Cámara no disponible en este navegador',
          desc: 'Usa la Barra Universal para registrar por apellido o conecta un lector óptico.',
        });
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: nextFacing } },
          audio: false,
        });
        if (requestVersion !== cameraRequestVersion.current) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (requestVersion !== cameraRequestVersion.current) return;
        await ensureScanContext('CAMERA');
        if (requestVersion === cameraRequestVersion.current) {
          cameraAutoOpenBlocked.current = false;
          setCameraLive(true);
        }
      } catch (camErr) {
        if (requestVersion !== cameraRequestVersion.current) return;
        stopCameraStream();
        const denied =
          camErr instanceof Error && (camErr.name === 'NotAllowedError' || camErr.name === 'SecurityError');
        if (gateOperator) {
          cameraAutoOpenBlocked.current = denied || (camErr instanceof Error && camErr.name === 'NotFoundError');
          setCameraOpen(false);
        }
        setBanner({
          tone: 'warning',
          title: denied ? 'Permiso de cámara denegado' : 'No se pudo iniciar la cámara',
          desc: denied
            ? 'Autoriza el permiso de cámara en la barra del navegador o usa la Barra Universal.'
            : 'Verifica que otra aplicación no esté ocupando la cámara.',
        });
      }
    },
    [currentGateDay, ensureScanContext, facingMode, gateOperator, stopCameraStream]
  );

  // Continuous QR detection loop when camera is live and no preview is frozen
  useEffect(() => {
    if (!cameraLive || !cameraOpen || activePreview) return;
    const detector = detectorRef.current;
    if (!detector) return;

    const requestVersion = cameraRequestVersion.current;
    let cancelled = false;
    let detecting = false;
    const id = window.setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || busy || detecting) return;
      detecting = true;
      try {
        const codes = await detector.detect(video);
        if (cancelled || requestVersion !== cameraRequestVersion.current) return;
        const raw = codes?.[0]?.rawValue?.trim();
        if (!raw || raw.length < 16) {
          lastOperatorQr.current = null;
        } else if (!gateOperator || raw !== lastOperatorQr.current) {
          await submitQrToken(raw);
        }
      } catch {
        // ignore transient frame decode error
      } finally {
        detecting = false;
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [cameraLive, cameraOpen, activePreview, busy, gateOperator, submitQrToken]);

  /* ------------------------------------------------------------------------ */
  /* Manual Preview, Confirm, Cancel, Shift Open/Close & Exceptions           */
  /* ------------------------------------------------------------------------ */

  const handleStartManualPreview = useCallback(
    async (student: GateRosterItem) => {
      if (busy || activePreview || previewRequestInFlight.current) return;
      previewRequestInFlight.current = true;
      setBusy(true);
      setBanner(null);
      try {
        const ctx = await ensureScanContext('MANUAL_DESKTOP');
        const reasonText = MANUAL_REASONS[manualReasonIdx]?.full || MANUAL_REASONS[0].full;
        const pv = await gateApi<ActiveScanPreview>(
          `/manual-previews?schoolId=${encodeURIComponent(school.id)}`,
          {
            method: 'POST',
            body: {
              scanContextId: ctx.id,
              studentId: student.studentId,
              identityVerified: true,
              reason: reasonText,
            },
          }
        );
        pendingConfirmKeyRef.current = null;
        setPhotoBroken(false);
        setActivePreview(pv);
        soundFX.open();
      } catch (err) {
        const e = err as Error;
        soundFX.alert();
        setBanner({ tone: 'warning', title: 'No se pudo abrir la ficha de verificación', desc: e.message });
      } finally {
        previewRequestInFlight.current = false;
        setBusy(false);
      }
    },
    [activePreview, busy, ensureScanContext, gateApi, manualReasonIdx, school.id]
  );

  const handleConfirmPreview = useCallback(async () => {
    if (busy || !activePreview) return;
    setBusy(true);
    setBanner(null);
    const pv = activePreview;
    const cameraVersionAtConfirmation = cameraRequestVersion.current;
    const idemKey = pendingConfirmKeyRef.current || newUuid();
    pendingConfirmKeyRef.current = idemKey;
    try {
      const confirmed = await gateApi<{
        id: string;
        punctuality?: GatePunctuality;
        effectiveArrivalAt?: string;
        recordedAt?: string;
      }>(`/previews/${encodeURIComponent(pv.id)}/confirm?schoolId=${encodeURIComponent(school.id)}`, {
        method: 'POST',
        idempotencyKey: idemKey,
        body: {},
      });
      pendingConfirmKeyRef.current = null;
      setActivePreview(null);
      setOmniQuery('');
      if (gateOperator && activeContext?.gateDayId) {
        setHwTokenInput('');
        resumeCameraAfterConfirmation.current = {
          gateDayId: activeContext.gateDayId,
          version: cameraVersionAtConfirmation,
        };
      }

      const finalPunctuality = confirmed.punctuality ?? pv.suggestedPunctuality ?? 'UNDETERMINED';
      const isLate = finalPunctuality === 'LATE';
      if (isLate) soundFX.alert();
      else soundFX.success();

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(isLate ? [45, 40, 45] : 45);
        } catch {
          // ignore
        }
      }

      const timeStr = formatLimaTime(confirmed.effectiveArrivalAt || confirmed.recordedAt);
      setConfirmedStamp({
        studentId: pv.student.id,
        gateDayId: activeContext?.gateDayId,
        punctuality: finalPunctuality,
        name: formatNaturalName(pv.student.displayName),
        section: parseSectionParts(pv.student.sectionLabel).cleanFull,
        time: timeStr,
        late: isLate,
      });

      if (currentGateDay?.id) {
        await loadEntries(currentGateDay.id, !gateOperator);
      }
    } catch (err) {
      const e = err as Error & { retryable?: boolean; status?: number; code?: string };
      if (e.retryable) {
        setBanner({
          tone: 'warning',
          title: 'Conexión interrumpida al confirmar el ingreso',
          desc: 'Conservamos la clave de idempotencia para reintentar sin duplicar el registro.',
          retryConfirm: true,
        });
      } else {
        pendingConfirmKeyRef.current = null;
        if (e.status === 410 || e.code === 'PREVIEW_EXPIRED') {
          setActivePreview(null);
        }
        setBanner({ tone: 'warning', title: 'No se pudo confirmar el ingreso', desc: e.message });
      }
    } finally {
      setBusy(false);
    }
  }, [activeContext?.gateDayId, activePreview, busy, currentGateDay?.id, gateApi, gateOperator, loadEntries, school.id]);

  useEffect(() => {
    if (!gateOperator || loading || busy || activePreview) return;
    const resume = resumeCameraAfterConfirmation.current;
    resumeCameraAfterConfirmation.current = null;
    if (!resume || cameraOpen || cameraAutoOpenBlocked.current || !channels.gateEnabled ||
      currentGateDay?.id !== resume.gateDayId || currentGateDay.state !== 'OPEN' ||
      cameraRequestVersion.current !== resume.version || document.querySelector('dialog[open]')) return;

    setCameraOpen(true);
    void startCameraStream();
  }, [activePreview, busy, cameraOpen, channels.gateEnabled, currentGateDay, gateOperator, loading, startCameraStream]);

  // Auto-dismiss confirmed stamp after 4.5s
  useEffect(() => {
    if (!confirmedStamp) return;
    const id = window.setTimeout(() => setConfirmedStamp(null), 4500);
    return () => window.clearTimeout(id);
  }, [confirmedStamp]);

  const handleCancelPreview = useCallback(async () => {
    if (busy || !activePreview) return;
    setBusy(true);
    const pvId = activePreview.id;
    try {
      await gateApi(`/previews/${encodeURIComponent(pvId)}/cancel?schoolId=${encodeURIComponent(school.id)}`, {
        method: 'POST',
        body: {},
      });
    } catch {
      // release locally even if already expired
    } finally {
      pendingConfirmKeyRef.current = null;
      setActivePreview(null);
      setBusy(false);
      soundFX.close();
    }
  }, [activePreview, busy, gateApi, school.id]);

  const handleOpenShiftDay = async () => {
    if (busy || !currentShift) return;
    setBusy(true);
    setBanner(null);
    try {
      await gateApi(`/days?schoolId=${encodeURIComponent(school.id)}`, {
        method: 'POST',
        body: { shiftId: currentShift.id, schoolDay: schoolDay || undefined },
      });
      soundFX.success();
      await loadContext(false);
    } catch (err) {
      const e = err as Error;
      setBanner({ tone: 'warning', title: 'No se pudo abrir el turno', desc: e.message });
    } finally {
      setBusy(false);
    }
  };

  const handleCloseShiftDay = async () => {
    if (busy || !currentGateDay) return;
    setBusy(true);
    setBanner(null);
    try {
      stopCameraStream();
      setCameraOpen(false);
      await gateApi(
        `/days/${encodeURIComponent(currentGateDay.id)}/close?schoolId=${encodeURIComponent(school.id)}`,
        { method: 'POST', body: {} }
      );
      setActiveContext(null);
      setActivePreview(null);
      setCloseConfirmOpen(false);
      soundFX.close();
      await loadContext(false);
      setBanner({
        tone: 'neutral',
        title: 'Turno de puerta cerrado correctamente',
        desc: 'Los esperados sin registro quedaron como falta de ingreso en puerta (sin generar faltas en aula).',
      });
    } catch (err) {
      const e = err as Error;
      setBanner({ tone: 'warning', title: 'No se pudo cerrar el turno', desc: e.message });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !currentGateDay) return;
    const trimmedReason = excReason.trim();
    const trimmedCode = excStudentCode.trim();
    if (!trimmedCode || trimmedReason.length < 10) {
      setBanner({
        tone: 'warning',
        title: 'Datos incompletos para la excepción',
        desc: 'Ingresa el código institucional del estudiante y un motivo auditable de al menos 10 caracteres.',
      });
      return;
    }
    setBusy(true);
    try {
      await gateApi(`/exceptions?schoolId=${encodeURIComponent(school.id)}`, {
        method: 'POST',
        body: {
          gateDayId: currentGateDay.id,
          studentCode: trimmedCode,
          declaredTime: excDeclaredTime,
          reason: trimmedReason,
        },
      });
      setExceptionOpen(false);
      setExcStudentCode('');
      setExcReason('');
      soundFX.success();
      setBanner({
        tone: 'success',
        title: 'Excepción registrada para revisión administrativa',
        desc: 'La hora declarada quedó auditada únicamente sobre el canal de puerta.',
      });
      await loadEntries(currentGateDay.id, true);
    } catch (err) {
      const ex = err as Error;
      setBanner({ tone: 'warning', title: 'No se pudo registrar la excepción', desc: ex.message });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleChannel = async (field: 'gate' | 'class', nextVal: boolean) => {
    if (busy || !isAdmin) return;
    const nextGate = field === 'gate' ? nextVal : channels.gateEnabled;
    const nextClass = field === 'class' ? nextVal : channels.classEnabled;
    if (!nextGate && !nextClass) {
      setBanner({
        tone: 'warning',
        title: 'Al menos un canal debe permanecer activo',
        desc: 'El colegio debe mantener habilitado Control de puerta, Control de aula o ambos.',
      });
      return;
    }
    setBusy(true);
    try {
      const updated = await gateApi<{ gateEnabled: boolean; classEnabled: boolean; version: number }>(
        `/channels?schoolId=${encodeURIComponent(school.id)}`,
        {
          method: 'POST',
          body: {
            gateEnabled: nextGate,
            classEnabled: nextClass,
            expectedVersion: channels.version,
            reason: 'Actualización de módulos activos desde Control de puerta',
          },
        }
      );
      const normalized = {
        gateEnabled: updated.gateEnabled !== false,
        classEnabled: updated.classEnabled !== false,
        version: Number(updated.version || channels.version + 1),
      };
      setChannels(normalized);
      onChannelsUpdated?.(normalized);
    } catch (err) {
      const ex = err as Error;
      setBanner({ tone: 'warning', title: 'No se pudo actualizar los canales', desc: ex.message });
    } finally {
      setBusy(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Derived Data: Omni-Bar Matches, Grades Structure, Filtered Rows          */
  /* ------------------------------------------------------------------------ */

  const enrichedRoster = useMemo(
    () =>
      rosterItems.map((item) => {
        const parsed = parseSectionParts(item.sectionLabel);
        return {
          ...item,
          naturalName: formatNaturalName(item.displayName),
          initials: getInitials(item.displayName),
          gradeLabel: parsed.gradeLabel,
          sectionShort: parsed.sectionShort,
          cleanSection: parsed.cleanFull,
          gradeOrder: parsed.gradeOrder,
        };
      }),
    [rosterItems]
  );

  // Instant Omni-Bar candidate matches (prioritize NO_ENTRY so unarrived students can be registered in 1 keystroke!)
  // Issued school cards contain 32 random bytes encoded as hex.
  const operatorReadsQr = gateOperator && /^[0-9a-f]{64}$/i.test(omniQuery.trim()) &&
    !enrichedRoster.some(row => row.code.toLowerCase() === omniQuery.trim().toLowerCase());
  const omniMatches = useMemo(() => {
    const q = omniQuery.trim();
    if (!q || operatorReadsQr) return [];
    return enrichedRoster
      .filter((it) => matchesMultiTerm(q, `${it.naturalName} ${it.displayName} ${it.code} ${it.cleanSection}`))
      .sort((a, b) => {
        if (a.status === 'NO_ENTRY' && b.status !== 'NO_ENTRY') return -1;
        if (a.status !== 'NO_ENTRY' && b.status === 'NO_ENTRY') return 1;
        return a.naturalName.localeCompare(b.naturalName, 'es');
      })
      .slice(0, 5);
  }, [enrichedRoster, omniQuery, operatorReadsQr]);

  useEffect(() => {
    setOmniActiveIdx(0);
  }, [omniQuery]);

  // Global keyboard shortcuts: `/` or `F2` focuses Omni-Bar; Enter/Esc confirms/cancels frozen preview!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activePreview) {
        if (!gateOperator && e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          void handleConfirmPreview();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          void handleCancelPreview();
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.key === 'F2' || (e.key === '/' && !inInput)) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        omniInputRef.current?.focus();
        if (gateOperator) omniInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePreview, gateOperator, handleCancelPreview, handleConfirmPreview]);

  useEffect(() => {
    if (gateOperator && !loading && !busy && !document.querySelector('dialog[open]')) {
      omniInputRef.current?.focus({ preventScroll: true });
    }
  }, [activePreview?.id, busy, cameraOpen, currentGateDay?.id, gateOperator, loading]);

  // Grouped Grades + Sections for scalable `Por grados` accordion & dropdown
  const gradesSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        gradeLabel: string;
        gradeOrder: number;
        expected: number;
        entries: number;
        missing: number;
        sections: Map<
          string,
          {
            sectionShort: string;
            cleanSection: string;
            expected: number;
            entries: number;
            onTime: number;
            late: number;
            missingNames: string[];
          }
        >;
      }
    >();

    for (const it of enrichedRoster) {
      let g = map.get(it.gradeLabel);
      if (!g) {
        g = {
          gradeLabel: it.gradeLabel,
          gradeOrder: it.gradeOrder,
          expected: 0,
          entries: 0,
          missing: 0,
          sections: new Map(),
        };
        map.set(it.gradeLabel, g);
      }
      g.expected += 1;
      if (it.status === 'ENTRY') g.entries += 1;
      else if (it.status === 'NO_ENTRY') g.missing += 1;

      let sec = g.sections.get(it.sectionShort);
      if (!sec) {
        sec = {
          sectionShort: it.sectionShort,
          cleanSection: it.cleanSection,
          expected: 0,
          entries: 0,
          onTime: 0,
          late: 0,
          missingNames: [],
        };
        g.sections.set(it.sectionShort, sec);
      }
      sec.expected += 1;
      if (it.status === 'ENTRY') {
        sec.entries += 1;
        if (it.punctuality === 'LATE') sec.late += 1;
        else sec.onTime += 1;
      } else if (it.status === 'NO_ENTRY') {
        sec.missingNames.push(it.naturalName);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => a.gradeOrder - b.gradeOrder || a.gradeLabel.localeCompare(b.gradeLabel, 'es'))
      .map((g) => ({
        ...g,
        sectionsList: Array.from(g.sections.values()).sort((a, b) =>
          a.sectionShort.localeCompare(b.sectionShort, 'es')
        ),
      }));
  }, [enrichedRoster]);

  const totalSectionsCount = useMemo(
    () => gradesSummary.reduce((acc, g) => acc + g.sectionsList.length, 0),
    [gradesSummary]
  );

  // Filtered student rows for `En orden` mode
  const filteredStudentRows = useMemo(() => {
    return enrichedRoster
      .filter((it) => {
        if (selectedGradeFilter !== 'ALL' && it.gradeLabel !== selectedGradeFilter) return false;
        if (selectedSectionFilter !== 'ALL' && it.cleanSection !== selectedSectionFilter) return false;
        if (statusTab === 'ALL_ENTRIES' && it.status !== 'ENTRY') return false;
        if (statusTab === 'MISSING' && it.status !== 'NO_ENTRY') return false;
        if (statusTab === 'LATE' && !(it.status === 'ENTRY' && it.punctuality === 'LATE')) return false;
        if (statusTab === 'EXEMPT' && it.status !== 'EXEMPT') return false;
        return true;
      })
      .sort((a, b) => {
        if (a.arrivalTime && b.arrivalTime) {
          return b.arrivalTime.localeCompare(a.arrivalTime);
        }
        if (a.arrivalTime) return -1;
        if (b.arrivalTime) return 1;
        return a.naturalName.localeCompare(b.naturalName, 'es');
      });
  }, [enrichedRoster, selectedGradeFilter, selectedSectionFilter, statusTab]);

  // Filtered grades for `Por grados` mode
  const visibleGrades = useMemo(() => {
    if (selectedGradeFilter === 'ALL') return gradesSummary;
    return gradesSummary.filter((g) => g.gradeLabel === selectedGradeFilter);
  }, [gradesSummary, selectedGradeFilter]);

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <div className="mx-auto max-w-[1120px] py-12">
        <div className="space-y-6 animate-pulse">
          <div className="h-7 w-64 rounded-lg bg-[#EDE3DA]" />
          <div className="h-12 w-80 rounded-xl bg-[#EDE3DA]" />
          <div className="h-14 w-full rounded-2xl bg-white/80" />
          <div className="space-y-3 pt-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 w-full rounded-xl bg-white/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const shiftOpen = currentGateDay?.state === 'OPEN';
  const shiftClosed = currentGateDay?.state === 'CLOSED';
  const lateFromStr = formatShortTime(currentShift?.schedule?.lateFrom);
  const safePhoto =
    activePreview?.photoAvailable && isSafePreviewPhotoUrl(activePreview.student.photoUrl, school.id)
      ? activePreview.student.photoUrl
      : null;

  const operatorCanScan = Boolean(channels.gateEnabled && shiftOpen && gatePoints.length > 0);
  const operatorRosterReady = Boolean(channels.gateEnabled && gateDayDetail &&
    gateDayDetail.id === currentGateDay?.id && gateDayDetail.shiftId === currentShift?.id &&
    gateDayDetail.schoolId === school.id && gateDayDetail.schoolDay === schoolDay);
  const operatorPreview = channels.gateEnabled && currentGateDay &&
    activeContext?.gateDayId === currentGateDay.id ? activePreview : null;
  const operatorReceipt = channels.gateEnabled && currentGateDay &&
    confirmedStamp?.gateDayId === currentGateDay.id ? confirmedStamp : null;
  const feedback = (
    <AnimatePresence>
      {banner && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_POP }}
          role="alert"
          className={`mt-5 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            banner.tone === 'success'
              ? 'border-[#CBEAD9] bg-[#EDF8F2] text-[#146341]'
              : banner.tone === 'warning'
                ? 'border-[#F3D7B6] bg-[#FEF6EC] text-[#8A4A0B]'
                : 'border-[#E6DAD0] bg-[#FAF5F0] text-ink-secondary'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">{banner.title}</p>
              {banner.desc && <p className="mt-0.5 opacity-90">{banner.desc}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {banner.retryConfirm && (
              <button
                type="button"
                onClick={() => void handleConfirmPreview()}
                className="rounded-lg bg-wine px-3 py-1 font-semibold text-white"
              >
                Reintentar confirmación
              </button>
            )}
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="rounded-md p-1 opacity-70 hover:opacity-100"
              aria-label="Cerrar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}

      {!gateOperator && confirmedStamp && !activePreview && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: EASE_POP }}
          className="mt-5 flex items-center justify-between rounded-xl border border-[#CBEAD9] bg-[#EDF8F2] px-4 py-2.5 text-xs text-[#146341]"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D8F5E] text-white">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span>
              <strong>{confirmedStamp.name}</strong> ({confirmedStamp.section}) registrado correctamente
            </span>
          </div>
          <span className="font-mono font-semibold">
            {confirmedStamp.time} · {confirmedStamp.late ? 'Tardanza' : 'A tiempo'}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
  const cameraPanel = (
    <AnimatePresence>
      {cameraOpen && shiftOpen && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.24, ease: EASE_POP }}
          className="mt-5 overflow-hidden"
        >
          <div className="rounded-2xl border border-[#E4D7CD] bg-[#1F1015] p-4 text-white shadow-[0_12px_30px_rgba(30,14,20,0.16)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    cameraLive ? 'bg-[#34D399] animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <span className="text-xs font-semibold tracking-wide">
                  {cameraLive
                    ? gateOperator && !detectorRef.current
                      ? 'Cámara activa · Usa el lector óptico o la búsqueda'
                      : 'Lector QR activo · Enfoca el carnet escolar'
                    : 'Preparando cámara…'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === 'environment' ? 'user' : 'environment';
                    setFacingMode(next);
                    void startCameraStream(next);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white/90 hover:bg-white/15"
                >
                  <SwitchCamera className="h-3.5 w-3.5" />
                  <span>{facingMode === 'environment' ? 'Cámara trasera' : 'Cámara frontal'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCameraStream();
                    setCameraOpen(false);
                  }}
                  className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                  aria-label="Cerrar cámara"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_320px] md:items-center">
              <div className="relative aspect-[16/10] max-h-[280px] w-full overflow-hidden rounded-xl bg-black/70">
                <video
                  ref={attachCameraVideo}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-40 w-40 rounded-2xl border-2 border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
                </div>
              </div>

              <div className="space-y-3 text-xs text-white/80">
                <p className="leading-relaxed">
                  <strong className="text-white">Verificación humana obligatoria:</strong> al detectar un QR, la
                  ficha se congela 30 segundos con su foto privada antes de guardar el ingreso.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const raw = hwTokenInput.trim();
                    setHwTokenInput('');
                    if (raw) void submitQrToken(raw, 'MANUAL_DESKTOP');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    value={hwTokenInput}
                    onChange={(e) => setHwTokenInput(e.target.value)}
                    placeholder="Lector óptico directo (Enter)…"
                    autoComplete="off"
                    maxLength={256}
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-white/45 focus:border-[#E8B49A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busy || hwTokenInput.trim().length < 16}
                    className="rounded-lg bg-wine px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
  const gateSearch = (
    <div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Search className="h-[17px] w-[17px] shrink-0 text-wine" />
          <input
            ref={omniInputRef}
            type={operatorReadsQr && !activePreview ? "password" : "text"}
            readOnly={gateOperator && (busy || !!activePreview)}
            autoComplete={gateOperator ? "off" : undefined}
            autoCapitalize={gateOperator ? "none" : undefined}
            spellCheck={gateOperator ? false : undefined}
            aria-label={gateOperator ? "Escanea el carné o busca un estudiante" : "Buscar estudiante en puerta"}
            value={gateOperator && activePreview ? "" : omniQuery}
            onChange={(e) => setOmniQuery(e.target.value)}
            onKeyDown={(e) => {
              if (gateOperator && e.key === 'Enter') {
                e.preventDefault();
                if (busy || activePreview || e.repeat || e.nativeEvent.isComposing) return;
                if (operatorReadsQr) {
                  const token = omniQuery.trim();
                  setOmniQuery('');
                  void submitQrToken(token, 'MANUAL_DESKTOP');
                  return;
                }
              }
              if (!omniMatches.length) {
                if (e.key === 'Escape' && omniQuery) setOmniQuery('');
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setOmniActiveIdx((i) => (i + 1) % omniMatches.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setOmniActiveIdx((i) => (i - 1 + omniMatches.length) % omniMatches.length);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setOmniQuery('');
              } else if (e.key === 'Enter') {
                const chosen = omniMatches[omniActiveIdx];
                if (chosen && chosen.status === 'NO_ENTRY' && shiftOpen) {
                  e.preventDefault();
                  void handleStartManualPreview(chosen);
                }
              }
            }}
            placeholder={
              gateOperator && operatorCanScan ? "Escanea el carné o busca un estudiante…" : currentGateDay
                ? 'Busca un alumno por apellido o código para ver su hora o registrar su ingreso sin carnet…'
                : currentShift?.isSchoolDay === false
                  ? 'Hoy es día no lectivo en el calendario escolar…'
                  : 'Abre el turno para habilitar la búsqueda y registro rápido…'
            }
            disabled={gateOperator ? !operatorCanScan : !currentGateDay}
            className="w-full bg-transparent text-[14px] font-medium text-ink placeholder:font-normal placeholder:text-[#9E8F88] focus:outline-none disabled:cursor-not-allowed"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {omniQuery && !(gateOperator && activePreview) ? (
            <button
              type="button"
              onClick={() => setOmniQuery('')}
              className="rounded-md px-2 py-0.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Limpiar
            </button>
          ) : (
            <kbd className="hidden rounded-md bg-[#F5EEE8] px-2 py-1 font-mono text-[11px] font-bold text-ink-secondary sm:inline-block">
              F2
            </kbd>
          )}
        </div>
      </div>

      {/* Docked Instant Result Rows */}
      <AnimatePresence initial={false}>
        {omniQuery.trim().length > 0 && currentGateDay && (!gateOperator || (!activePreview && !operatorReadsQr && operatorCanScan && operatorRosterReady)) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: EASE_POP }}
            className="overflow-hidden border-t border-[#EFE5DD] bg-[#FAF5F0]"
          >
            {omniMatches.length === 0 ? (
              <div className="px-5 py-3 text-xs text-ink-muted">
                Sin coincidencias en este turno.
              </div>
            ) : (
              <div role="listbox" aria-label="Resultados rápidos de puerta" className="divide-y divide-[#EFE5DD]">
                {omniMatches.map((m, idx) => {
                  const isSelected = idx === omniActiveIdx;
                  const canRegister = m.status === 'NO_ENTRY' && shiftOpen;
                  return (
                    <div
                      key={m.studentId}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setOmniActiveIdx(idx)}
                      className={`flex flex-col justify-between gap-2.5 px-4 py-2.5 transition-colors sm:flex-row sm:items-center sm:px-5 ${
                        isSelected ? 'bg-[#F5EDE5]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#F2DFDF] text-[11px] font-bold text-wine">
                          {m.initials}
                        </span>
                        <span className="text-[13.5px] font-semibold text-ink">{m.naturalName}</span>
                        <span className="text-xs text-ink-secondary">{m.cleanSection}</span>
                        {m.status === 'ENTRY' ? (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              m.punctuality === 'LATE'
                                ? 'bg-[#FEF0DB] text-[#9A520B]'
                                : 'bg-[#E8F6EE] text-[#176B47]'
                            }`}
                          >
                            ✓ Ingresó {formatLimaTime(m.arrivalTime)} ·{' '}
                            {m.punctuality === 'LATE' ? 'Tardanza' : 'A tiempo'}
                          </span>
                        ) : m.status === 'EXEMPT' ? (
                          <span className="rounded-full bg-[#EFE7E0] px-2.5 py-0.5 text-[11px] font-medium text-[#6B5D57]">
                            Exento
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#EFE7E0] px-2.5 py-0.5 text-[11px] font-medium text-[#6B5D57]">
                            Sin ingreso hoy
                          </span>
                        )}
                      </div>

                      {canRegister && (
                        <div className="flex items-center gap-2 sm:shrink-0">
                          <select
                            value={manualReasonIdx}
                            onChange={(e) => setManualReasonIdx(Number(e.target.value))}
                            aria-label="Motivo de ingreso sin carnet"
                            className="rounded-lg border border-[#E3D6CC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4A3F3B] focus:border-wine focus:outline-none"
                          >
                            {MANUAL_REASONS.map((r, rIdx) => (
                              <option key={r.short} value={rIdx}>
                                {r.short}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleStartManualPreview(m)}
                            className="inline-flex items-center gap-1.5 rounded-[9px] bg-wine px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#651D30] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Registrar ingreso</span>
                            {isSelected && (
                              <span className="font-mono text-[11px] text-[#F3CBD4]">↵</span>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
  return (
    <div className={gateOperator ? "mx-auto w-full max-w-[1108px] pb-14 pt-1" : "mx-auto max-w-[1120px] pb-14 pt-1"}>
      {gateOperator ? (
        <GateOperatorConsole
          key={currentGateDay?.id ?? currentShift?.id ?? school.id}
          schoolDay={schoolDay}
          shiftLabel={currentShift ? [currentShift.name, currentShift.levelName].filter(Boolean).join(' · ') : 'Turno escolar'}
          shiftSelector={shifts.length > 1 ? (
            <select aria-label="Turno escolar" className={workspaceButton} value={currentShift?.id ?? ''}
              disabled={busy || entriesLoading || !!activePreview} onChange={event => {
                setCameraOpen(false);
                stopCameraStream();
                setOmniQuery('');
                void handleSelectShift(event.target.value);
              }}>
              {shifts.map(shift => <option key={shift.id} value={shift.id}>{shift.name} · {shift.levelName}</option>)}
            </select>
          ) : undefined}
          status={!channels.gateEnabled ? { label: 'Control de puerta desactivado', tone: 'text-ink-secondary', dot: 'bg-ink-muted' }
            : shiftOpen ? { label: 'Recepción abierta', tone: 'bg-[#e8f2ea] text-[#235438]', dot: 'bg-[#2b7a4b]' }
            : { label: shiftClosed ? 'Turno cerrado' : currentShift?.isSchoolDay === false ? 'Día no lectivo' : 'Recepción sin abrir', tone: 'text-ink-secondary', dot: 'bg-ink-muted' }}
          scheduleLabel={channels.gateEnabled && shiftOpen && currentShift?.schedule?.closeTime ? "Cierra a las " + formatShortTime(currentShift?.schedule.closeTime) : ""}
          closeLabel={currentGateDay?.closedAt ? "Cerrado a las " + formatShortTime(formatLimaTime(currentGateDay.closedAt))
            : currentShift?.schedule?.closeTime ? "Cierre automático a las " + formatShortTime(currentShift?.schedule.closeTime) : ""}
          controls={<>
            {gatePoints.length > 1 && operatorCanScan && (
              <select value={selectedPointId} onChange={event => setSelectedPointId(event.target.value)}
                disabled={busy || !!activePreview} aria-label="Punto de ingreso" className={workspaceButton}>
                {gatePoints.map(point => <option key={point.id} value={point.id}>{point.name}</option>)}
              </select>
            )}
            {operatorCanScan && <button type="button" className={workspaceButton} aria-pressed={cameraOpen}
              onClick={() => {
                setCameraOpen(!cameraOpen);
                if (cameraOpen) stopCameraStream();
                else void startCameraStream(facingMode);
              }}>
              <Camera size={16} aria-hidden="true" />{cameraOpen ? 'Ocultar cámara' : 'Usar cámara'}
            </button>}
            {channels.gateEnabled && shiftClosed && currentGateDay && (
              <button type="button" className={workspaceButton} disabled={busy || gatePoints.length === 0}
                onClick={() => setExceptionOpen(true)}>
                <Plus size={16} aria-hidden="true" />Registrar ingreso
              </button>
            )}
          </>}
          feedback={feedback}
          scanner={<div className="overflow-hidden rounded-[10px] border border-wine/60 focus-within:ring-2 focus-within:ring-wine/30">{gateSearch}</div>}
          camera={cameraPanel}
          verification={operatorPreview && <GateOperatorVerification
            name={formatNaturalName(operatorPreview.student.displayName)}
            section={parseSectionParts(operatorPreview.student.sectionLabel).cleanFull}
            photo={safePhoto && !photoBroken ? <img src={safePhoto} alt="Foto privada de verificación"
              referrerPolicy="no-referrer" onError={() => setPhotoBroken(true)} className="size-full object-cover" /> : null}
            time={formatShortTime(formatLimaTime(operatorPreview.observedAt))}
            punctuality={operatorPreview.suggestedPunctuality}
            remaining={previewRemainingSec}
            busy={busy}
            onConfirm={() => void handleConfirmPreview()}
            onCancel={() => void handleCancelPreview()}
          />}
          ready={operatorCanScan && !activePreview && !busy}
          processing={busy && !activePreview}
          hasDay={Boolean(channels.gateEnabled && currentGateDay)}
          closed={shiftClosed}
          loading={entriesLoading}
          roster={operatorRosterReady ? enrichedRoster : null}
          metrics={metrics}
          grades={operatorRosterReady ? gradesSummary : []}
          receipt={operatorReceipt}
          formatTime={timestamp => formatShortTime(formatLimaTime(timestamp))}
          onRefresh={() => { if (currentGateDay) void loadEntries(currentGateDay.id, false); }}
          onVerify={studentId => {
            if (!operatorCanScan || !operatorRosterReady || !currentGateDay) return;
            const student = enrichedRoster.find(row => row.studentId === studentId && row.status === 'NO_ENTRY');
            if (student) void handleStartManualPreview(student);
          }}
          beforeDetails={() => {
            setCameraOpen(false);
            stopCameraStream();
          }}
        />
      ) : (<>
      {/* -------------------------------------------------------------------- */}
      {/* 1. PURE EDITORIAL HEADER (Figma 57:122 — Zero KPI Boxes!)            */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          {/* Shift Segmented Switch + Schedule Context */}
          <div className="flex flex-wrap items-center gap-3">
            {shifts.length > 0 && (
              <div
                role="tablist"
                aria-label="Seleccionar turno escolar"
                className="inline-flex items-center gap-0.5 rounded-[10px] bg-[#F1E9E2] p-1"
              >
                {shifts.map((sh) => {
                  const active = sh.id === currentShift?.id;
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => void handleSelectShift(sh.id)}
                      className={`relative rounded-[7px] px-3 py-1 text-xs transition-colors ${
                        active ? 'font-semibold text-wine' : 'font-medium text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="gate-shift-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-[7px] bg-white shadow-[0_1px_2px_rgba(30,20,18,0.06)]"
                        />
                      )}
                      <span className="relative z-10">
                        {sh.levelName} · {sh.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Status Pill */}
            {shiftOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F5EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B47]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1D8F5E] animate-pulse" />
                Abierto
              </span>
            ) : shiftClosed ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE7E0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C4F4A]">
                Turno cerrado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF0DB] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A520B]">
                Turno sin abrir
              </span>
            )}

            <span className="text-xs text-ink-muted">
              {gradesSummary.length > 0
                ? `${gradesSummary.length} ${gradesSummary.length === 1 ? 'grado' : 'grados'} · ${totalSectionsCount} ${
                    totalSectionsCount === 1 ? 'sección' : 'secciones'
                  }`
                : schoolDay || 'Jornada escolar'}
              {lateFromStr !== '—' ? ` · Corte ${lateFromStr}` : ''}
            </span>

            {gatePoints.length > 1 && (
              <select
                value={selectedPointId}
                onChange={(e) => setSelectedPointId(e.target.value)}
                aria-label="Punto de ingreso"
                className="rounded-lg border border-[#E5D9CF] bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-wine focus:outline-none"
              >
                {gatePoints.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Giant Editorial Count */}
          <div className="flex items-baseline gap-3.5">
            <span className="font-serif text-[44px] font-semibold leading-none tracking-[-0.03em] text-ink sm:text-[48px]">
              {currentGateDay ? metrics.entries : '—'}
            </span>
            <span className="font-serif text-lg font-normal text-ink-secondary sm:text-[20px]">
              {currentGateDay
                ? `de ${metrics.expected} estudiantes hoy`
                : currentShift?.isSchoolDay === false
                  ? currentShift.dayReason || 'Día no lectivo en calendario'
                  : 'Abre el turno para iniciar el registro de puerta'}
            </span>
          </div>
        </div>

        {/* Quiet Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {serverClockStr && (
            <span className="hidden items-center gap-1.5 rounded-lg border border-[#EAE0D8] bg-[#FAF5F0] px-2.5 py-1.5 font-mono text-xs font-medium text-ink-secondary lg:inline-flex">
              <Clock className="h-3.5 w-3.5 text-ink-muted" />
              {serverClockStr}
            </span>
          )}

          {shiftOpen && (
            <button
              type="button"
              onClick={() => {
                const next = !cameraOpen;
                setCameraOpen(next);
                if (next) {
                  void startCameraStream(facingMode);
                } else {
                  stopCameraStream();
                }
              }}
              className={`inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-xs font-medium transition-all ${
                cameraOpen
                  ? 'border-wine bg-wine-soft/70 text-wine'
                  : 'border-[#E5D9CF] bg-white text-[#3A2F2C] hover:border-wine/40'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{cameraOpen ? 'Ocultar cámara' : 'Usar cámara'}</span>
            </button>
          )}

          {!currentGateDay && isAdmin && currentShift?.isSchoolDay !== false && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleOpenShiftDay()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-wine px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#651D30] disabled:opacity-50"
            >
              <DoorOpen className="h-3.5 w-3.5" />
              <span>Abrir turno</span>
            </button>
          )}

          {shiftOpen && isAdmin && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCloseConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#2B0D16] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F1522] disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5 text-[#F6E4DC]" />
              <span>Cerrar turno</span>
            </button>
          )}

          {shiftClosed && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setExceptionOpen(true)}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#E5D9CF] bg-white px-3.5 py-2 text-xs font-semibold text-wine transition-colors hover:bg-wine-soft/40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Registrar excepción</span>
            </button>
          )}

          {isAdmin && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setChannelsMenuOpen((v) => !v)}
                title="Módulos activos del colegio"
                aria-label="Módulos activos del colegio"
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#E5D9CF] bg-white text-ink-secondary transition-colors hover:border-wine/35 hover:text-wine"
              >
                <Settings2 className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {channelsMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_POP }}
                    className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-[#E5D9CF] bg-white p-4 shadow-[0_14px_34px_rgba(30,20,18,0.12)]"
                  >
                    <div className="flex items-center justify-between pb-2.5">
                      <span className="text-xs font-semibold text-ink">Canales activos del colegio</span>
                      <button
                        type="button"
                        onClick={() => setChannelsMenuOpen(false)}
                        className="rounded-md p-0.5 text-ink-muted hover:text-ink"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2.5 border-t border-[#F1E8E0] pt-2.5 text-xs">
                      <label className="flex cursor-pointer items-center justify-between py-1">
                        <span className="font-medium text-ink">Control de puerta</span>
                        <input
                          type="checkbox"
                          checked={channels.gateEnabled}
                          disabled={busy}
                          onChange={(e) => void handleToggleChannel('gate', e.target.checked)}
                          className="h-4 w-4 accent-[#7A243A]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between py-1">
                        <span className="font-medium text-ink">Asistencia en aula</span>
                        <input
                          type="checkbox"
                          checked={channels.classEnabled}
                          disabled={busy}
                          onChange={(e) => void handleToggleChannel('class', e.target.checked)}
                          className="h-4 w-4 accent-[#7A243A]"
                        />
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* FEEDBACK BANNER OR CONFIRMED STAMP                                   */}
      {/* -------------------------------------------------------------------- */}
      {feedback}


      {/* -------------------------------------------------------------------- */}
      {/* OPTIONAL LIVE OPTICAL QR CAMERA PANEL (Mobile One-Handed + Desktop)  */}
      {/* -------------------------------------------------------------------- */}
      {cameraPanel}


      {/* -------------------------------------------------------------------- */}
      {/* 2. SIGNATURE UNIVERSAL OMNI-BAR + 30s FROZEN IDENTITY PASS           */}
      {/*    (21st CommandMenu keyboard & spring height-morph pattern)         */}
      {/* -------------------------------------------------------------------- */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#DECFC3] bg-white shadow-[0_8px_24px_-4px_rgba(46,20,26,0.06)] transition-shadow focus-within:border-wine/65 focus-within:shadow-[0_10px_28px_-4px_rgba(122,36,58,0.11)]">
        {activePreview ? (
          /* 30-SECOND FROZEN INSTITUTIONAL VERIFICATION PASS */
          <motion.div
            key="frozen-preview"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_POP }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#5B1629] to-[#7A243A] px-4 py-2.5 text-white sm:px-5">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] uppercase">
                <ShieldCheck className="h-4 w-4 text-[#9BF0C7]" />
                <span>Identidad verificada · Ficha congelada</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="text-[#F3D3C6]">{activePreview.student.code}</span>
                <span className="rounded-md bg-white/15 px-2 py-0.5 font-semibold text-white">
                  00:{String(previewRemainingSec).padStart(2, '0')}s
                </span>
              </div>
            </div>

            {/* Smooth 30s countdown hairline */}
            <div className="h-1 w-full bg-[#F2E8E1]">
              <div
                className="h-full bg-wine transition-all duration-300"
                style={{ width: `${Math.min(100, (previewRemainingSec / 30) * 100)}%` }}
              />
            </div>

            <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-[74px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E6D8CE] bg-[#F5ECE6]">
                  {safePhoto && !photoBroken ? (
                    <img
                      src={safePhoto}
                      alt="Fotografía privada de verificación"
                      referrerPolicy="no-referrer"
                      onError={() => setPhotoBroken(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-[10px] font-semibold leading-tight text-wine/70 px-1">
                      Sin foto
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <h2 className="font-serif text-lg font-semibold text-ink sm:text-xl">
                    {formatNaturalName(activePreview.student.displayName)}
                  </h2>
                  <p className="text-xs font-medium text-ink-secondary">
                    {parseSectionParts(activePreview.student.sectionLabel).cleanFull}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        activePreview.suggestedPunctuality === 'LATE'
                          ? 'bg-[#FEF0DB] text-[#9A520B]'
                          : 'bg-[#E6F6EE] text-[#146341]'
                      }`}
                    >
                      ● {activePreview.suggestedPunctuality === 'LATE' ? 'Tardanza' : 'A tiempo'}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Hora servidor: {formatLimaTime(activePreview.observedAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCancelPreview()}
                  className="rounded-xl border border-[#E3D6CC] bg-white px-3.5 py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-[#FAF5F0] disabled:opacity-50"
                >
                  Cancelar <kbd className="ml-1 font-mono text-[10px] opacity-70">Esc</kbd>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmPreview()}
                  className="inline-flex items-center gap-2 rounded-xl bg-wine px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#651D30] disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>Confirmar ingreso</span>
                  <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">↵</kbd>
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          gateSearch
        )}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 3. SCALABLE TABS + COMPACT GRADE DROPDOWN + VIEW SWITCH              */}
      {/*    (Figma 57:122 — Zero horizontal pill overflow!)                   */}
      {/* -------------------------------------------------------------------- */}
      <div className="mt-7">
        <div className="flex flex-col justify-between gap-3 border-b border-[#EDE3DA] sm:flex-row sm:items-center">
          {/* Status Tabs */}
          <div className="flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'ALL_ENTRIES' as StatusTab, label: 'Ingresos', count: metrics.entries },
                {
                  id: 'MISSING' as StatusTab,
                  label: shiftClosed ? 'Sin ingreso' : 'Faltan llegar',
                  count: metrics.noEntry,
                },
                { id: 'LATE' as StatusTab, label: 'Tardanzas', count: metrics.late },
                { id: 'EXEMPT' as StatusTab, label: 'Exentos', count: metrics.exempt },
              ] as const
            ).map((t) => {
              const active = viewMode === 'ORDER' && statusTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFX.tick();
                    setStatusTab(t.id);
                    if (viewMode !== 'ORDER') setViewMode('ORDER');
                  }}
                  className={`relative flex shrink-0 items-center gap-2 pb-2.5 text-[13.5px] transition-colors ${
                    active ? 'font-semibold text-ink' : 'font-medium text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`font-mono text-xs ${
                      active ? 'font-semibold text-wine' : 'text-[#A69891]'
                    }`}
                  >
                    {currentGateDay ? t.count : 0}
                  </span>
                  {active && (
                    <motion.span
                      layoutId="gate-status-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-wine"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Filter Controls: Compact Grade Select + View Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2.5 pb-2">
            {gradesSummary.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5D9CF] bg-white px-2.5 py-1 text-xs">
                <span className="text-ink-muted">Grado:</span>
                <select
                  value={selectedGradeFilter}
                  onChange={(e) => {
                    setSelectedGradeFilter(e.target.value);
                    setSelectedSectionFilter('ALL');
                  }}
                  aria-label="Filtrar por grado"
                  className="bg-transparent font-semibold text-ink focus:outline-none"
                >
                  <option value="ALL">Todos ({gradesSummary.length})</option>
                  {gradesSummary.map((g) => (
                    <option key={g.gradeLabel} value={g.gradeLabel}>
                      {g.gradeLabel} ({g.entries}/{g.expected})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedSectionFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedSectionFilter('ALL')}
                className="inline-flex items-center gap-1 rounded-lg bg-wine-soft px-2.5 py-1 text-xs font-semibold text-wine"
              >
                <span>{selectedSectionFilter}</span>
                <X className="h-3 w-3" />
              </button>
            )}

            <div
              role="group"
              aria-label="Modo de visualización"
              className="inline-flex items-center gap-0.5 rounded-lg bg-[#F1E9E2] p-0.5"
            >
              {(
                [
                  { id: 'ORDER' as ListViewMode, label: 'En orden' },
                  { id: 'GRADES' as ListViewMode, label: 'Por grados' },
                ] as const
              ).map((m) => {
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundFX.morph();
                      setViewMode(m.id);
                    }}
                    className={`relative rounded-[6px] px-2.5 py-1 text-[11.5px] transition-colors ${
                      active ? 'font-semibold text-wine' : 'font-medium text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="gate-view-mode-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-[6px] bg-white shadow-[0_1px_2px_rgba(30,20,18,0.06)]"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* LIST BODY: EMPTY / LOADING / ORDER VIEW / GRADES ACCORDION VIEW    */}
        {/* ------------------------------------------------------------------ */}
        {!currentGateDay ? (
          <div className="py-16 text-center">
            {currentShift?.isSchoolDay === false ? (
              <>
                <p className="font-serif text-lg text-ink">
                  Hoy es día no lectivo según el calendario escolar
                </p>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {currentShift.dayReason ? `${currentShift.dayReason}. ` : ''}
                  Si hay una actividad extraordinaria, habilita esta fecha en{' '}
                  <strong className="font-semibold text-ink-secondary">Horarios y calendario</strong> para
                  abrir el turno de puerta.
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-lg text-ink">El turno aún no ha sido abierto hoy</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {isAdmin
                    ? 'Haz clic en «Abrir turno» arriba para fijar el padrón esperado y comenzar a recibir ingresos.'
                    : 'Solicita al administrador la apertura del turno escolar.'}
                </p>
              </>
            )}
          </div>
        ) : entriesLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-xs text-ink-muted">
            <RefreshCw className="h-4 w-4 animate-spin text-wine" />
            <span>Actualizando registros del turno…</span>
          </div>
        ) : viewMode === 'GRADES' ? (
          /* INFINITE-SCALE EXPANDABLE GRADE ACCORDION (Figma 57:122) */
          <div className="mt-2 divide-y divide-[#F1E8E0]">
            {visibleGrades.length === 0 ? (
              <div className="py-12 text-center text-xs text-ink-muted">
                No hay grados registrados en este turno.
              </div>
            ) : (
              visibleGrades.map((g) => {
                const isExpanded = Boolean(expandedGrades[g.gradeLabel]);
                const pct = g.expected > 0 ? Math.round((g.entries / g.expected) * 100) : 0;
                const isComplete = g.missing === 0 && g.expected > 0;
                const compactSectionsSummary = g.sectionsList
                  .slice(0, 4)
                  .map((s) => `${s.sectionShort} ${s.entries}/${s.expected}`)
                  .join('  ·  ');
                const extraSections =
                  g.sectionsList.length > 4 ? `  ·  +${g.sectionsList.length - 4} más` : '';

                return (
                  <div
                    key={g.gradeLabel}
                    className={`transition-colors ${
                      isExpanded
                        ? 'my-1.5 rounded-xl border border-[#E6D9CE] bg-[#F8F2EC]'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tick();
                        setExpandedGrades((prev) => ({
                          ...prev,
                          [g.gradeLabel]: !prev[g.gradeLabel],
                        }));
                      }}
                      className="grid w-full grid-cols-1 items-center gap-2 px-3 py-3.5 text-left sm:grid-cols-[220px_1fr_200px_165px] sm:gap-4"
                    >
                      <div className="flex items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-wine" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                        )}
                        <span
                          className={`text-[14px] font-semibold ${
                            isExpanded ? 'text-wine' : 'text-ink'
                          }`}
                        >
                          {g.gradeLabel}
                        </span>
                      </div>

                      <div
                        className={`truncate text-xs ${
                          isExpanded ? 'font-medium text-wine' : 'font-mono text-ink-secondary'
                        }`}
                      >
                        {isExpanded
                          ? `${g.sectionsList.length} ${
                              g.sectionsList.length === 1 ? 'sección desplegada' : 'secciones desplegadas'
                            }`
                          : `${compactSectionsSummary}${extraSections}`}
                      </div>

                      <div className="hidden items-center gap-2.5 sm:flex">
                        <div className="h-[5px] w-36 overflow-hidden rounded-full bg-[#EAE0D7]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isComplete ? 'bg-[#1D8F5E]' : 'bg-wine'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11.5px] text-ink-muted">{pct}%</span>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-mono text-[13.5px] font-bold text-ink">
                          {g.entries} / {g.expected}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isComplete
                              ? 'bg-[#E6F5ED] text-[#176B47]'
                              : 'bg-[#F2EAE3] text-[#6B5D57]'
                          }`}
                        >
                          {isComplete ? 'Completo' : `${g.missing} faltan`}
                        </span>
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: EASE_POP }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-1.5 px-3 pb-3 pt-0.5 sm:pl-9">
                            {g.sectionsList.map((sec) => {
                              const secMissing = sec.missingNames.length;
                              const detailText =
                                secMissing === 0
                                  ? `Todos ingresaron · ${sec.onTime} a tiempo${
                                      sec.late > 0 ? `, ${sec.late} ${sec.late === 1 ? 'tardanza' : 'tardanzas'}` : ''
                                    }`
                                  : `Faltan: ${sec.missingNames.slice(0, 3).join(', ')}${
                                      secMissing > 3 ? ` (+${secMissing - 3})` : ''
                                    }`;
                              return (
                                <div
                                  key={sec.cleanSection}
                                  className="flex flex-col justify-between gap-2 rounded-lg bg-white px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                                >
                                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-6">
                                    <span className="w-40 shrink-0 font-semibold text-ink">
                                      Sección {sec.sectionShort}
                                    </span>
                                    <span
                                      className={`truncate ${
                                        secMissing > 0 ? 'text-wine' : 'text-ink-secondary'
                                      }`}
                                    >
                                      {detailText}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
                                    <span className="font-mono font-semibold text-ink">
                                      {sec.entries} / {sec.expected}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        soundFX.tick();
                                        setSelectedGradeFilter(g.gradeLabel);
                                        setSelectedSectionFilter(sec.cleanSection);
                                        setStatusTab(secMissing > 0 ? 'MISSING' : 'ALL_ENTRIES');
                                        setViewMode('ORDER');
                                      }}
                                      className="font-semibold text-wine hover:underline"
                                    >
                                      Ver lista →
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* SERENE 4-COLUMN CHRONOLOGICAL / FILTERED STUDENT LIST */
          <div className="divide-y divide-[#F2EAE3]">
            {filteredStudentRows.length === 0 ? (
              <div className="py-14 text-center text-xs text-ink-muted">
                {statusTab === 'ALL_ENTRIES'
                  ? 'Aún no se han registrado ingresos en este filtro.'
                  : statusTab === 'MISSING'
                    ? 'Todos los estudiantes de este filtro ya registraron su ingreso.'
                    : 'Sin registros para esta pestaña.'}
              </div>
            ) : (
              filteredStudentRows.map((row) => {
                const isLate = row.status === 'ENTRY' && row.punctuality === 'LATE';
                const isEntry = row.status === 'ENTRY';
                const canQuickRegister = row.status === 'NO_ENTRY' && shiftOpen;
                return (
                  <div
                    key={row.studentId}
                    className="group grid grid-cols-1 items-center gap-2 px-1 py-3.5 transition-colors hover:bg-white/55 sm:grid-cols-[1fr_210px_160px_190px] sm:gap-4"
                  >
                    {/* Col 1: Avatar + Student Name */}
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          isLate
                            ? 'bg-[#FEF0DB] text-[#9A520B]'
                            : isEntry
                              ? 'bg-[#E7F5EE] text-[#176B47]'
                              : 'bg-[#F4ECE6] text-[#5C4F4A]'
                        }`}
                      >
                        {row.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">{row.naturalName}</p>
                        <p className="font-mono text-[10.5px] text-ink-muted sm:hidden">{row.cleanSection}</p>
                      </div>
                    </div>

                    {/* Col 2: Section */}
                    <div className="hidden truncate text-[13px] text-ink-secondary sm:block">
                      {row.cleanSection}
                    </div>

                    {/* Col 3: Method */}
                    <div
                      className={`hidden text-[12.5px] sm:block ${
                        row.method === 'MANUAL' ? 'font-medium text-wine' : 'text-ink-muted'
                      }`}
                    >
                      {isEntry ? methodLabel(row.method) : row.status === 'EXEMPT' ? 'Exención' : 'En espera'}
                    </div>

                    {/* Col 4: Time + Status / Quick Register */}
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      {isEntry ? (
                        <>
                          <span className="font-mono text-[13px] font-medium text-ink">
                            {formatLimaTime(row.arrivalTime)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isLate ? 'bg-[#FEF0DB] text-[#9A520B]' : 'bg-[#E8F6EE] text-[#176B47]'
                            }`}
                          >
                            {isLate ? 'Tardanza' : 'A tiempo'}
                          </span>
                        </>
                      ) : canQuickRegister ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStartManualPreview(row)}
                          className="rounded-lg border border-[#E3D6CC] bg-white px-3 py-1 text-xs font-semibold text-wine transition-colors hover:border-wine hover:bg-wine hover:text-white"
                        >
                          Registrar →
                        </button>
                      ) : (
                        <span className="rounded-full bg-[#EFE7E0] px-2.5 py-0.5 text-[11px] font-medium text-[#6B5D57]">
                          {row.status === 'EXEMPT' ? 'Exento' : shiftClosed ? 'Sin ingreso' : 'Pendiente'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Quiet 1-Line Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E8E0] pt-3.5 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${shiftOpen ? 'bg-[#1D8F5E]' : 'bg-[#B8A9A1]'}`}
            />
            <span>
              {shiftOpen
                ? `${metrics.onTime} a tiempo · ${metrics.late} ${
                    metrics.late === 1 ? 'tardanza' : 'tardanzas'
                  } · Sincronización automática en vivo`
                : 'Control de puerta independiente de Asistencia en aula'}
            </span>
          </div>
          {currentGateDay && (
            <button
              type="button"
              onClick={() => void loadEntries(currentGateDay.id, false)}
              className="font-medium text-wine hover:underline"
            >
              Actualizar ahora →
            </button>
          )}
        </div>
      </div>

      </>)}

      {/* -------------------------------------------------------------------- */}
      {/* CLOSE SHIFT CONFIRMATION MODAL                                       */}
      {/* -------------------------------------------------------------------- */}
      <AnimatePresence>
        {closeConfirmOpen && currentGateDay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: EASE_POP }}
              className="w-full max-w-md rounded-2xl border border-[#E5D9CF] bg-white p-6 shadow-xl"
            >
              <h2 className="font-serif text-xl font-semibold text-ink">Cerrar turno de puerta</h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                Se cerrará el turno <strong>{currentShift?.name}</strong> con{' '}
                <strong>{metrics.entries}</strong> ingresos confirmados de{' '}
                <strong>{metrics.expected}</strong> esperados. Los{' '}
                <strong>{metrics.noEntry}</strong> estudiantes pendientes quedarán como falta de ingreso en
                puerta (sin generar ausencias en aula).
              </p>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCloseConfirmOpen(false)}
                  className="rounded-xl border border-[#E3D6CC] px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-[#FAF5F0]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCloseShiftDay()}
                  className="rounded-xl bg-wine px-4 py-2 text-xs font-semibold text-white hover:bg-[#651D30] disabled:opacity-50"
                >
                  Confirmar cierre
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {exceptionOpen && currentGateDay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          >
            <motion.form
              onSubmit={(e) => void handleSubmitException(e)}
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: EASE_POP }}
              className="w-full max-w-md rounded-2xl border border-[#E5D9CF] bg-white p-6 shadow-xl"
            >
              <h2 className="font-serif text-xl font-semibold text-ink">Excepción posterior al cierre</h2>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Registra una llegada extemporánea sustentada para revisión administrativa.
              </p>
              <div className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 font-medium text-ink">
                    <span>Código del estudiante</span>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={excStudentCode}
                      onChange={(e) => setExcStudentCode(e.target.value)}
                      placeholder="Ej. EST-2026-0014"
                      className="w-full rounded-lg border border-[#E3D6CC] px-3 py-2 font-mono text-xs focus:border-wine focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 font-medium text-ink">
                    <span>Hora declarada</span>
                    <input
                      type="time"
                      required
                      value={excDeclaredTime}
                      onChange={(e) => setExcDeclaredTime(e.target.value)}
                      className="w-full rounded-lg border border-[#E3D6CC] px-3 py-2 font-mono text-xs focus:border-wine focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block space-y-1 font-medium text-ink">
                  <span>Motivo documentado (mín. 10 caracteres)</span>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    maxLength={400}
                    value={excReason}
                    onChange={(e) => setExcReason(e.target.value)}
                    placeholder="Ej.: Cita médica acreditada con constancia física en portería"
                    className="w-full rounded-lg border border-[#E3D6CC] px-3 py-2 text-xs focus:border-wine focus:outline-none"
                  />
                </label>
              </div>
              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setExceptionOpen(false)}
                  className="rounded-xl border border-[#E3D6CC] px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-[#FAF5F0]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-wine px-4 py-2 text-xs font-semibold text-white hover:bg-[#651D30] disabled:opacity-50"
                >
                  Enviar excepción
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
