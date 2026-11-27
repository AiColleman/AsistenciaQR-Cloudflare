'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  IdCard,
  Lock,
  Plus,
  Search,
  User,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  createStudentRecord,
  deactivateStudentRecord,
  fetchStudentPhoto,
  fetchStudentsList,
  updateStudentRecord,
  uploadStudentPhoto,
  type StudentRecord,
  type WorkspaceSchool,
} from '@/ui/lib/workspace-api';
import { WorkspaceModuleHost } from '@/ui/components/WorkspaceModuleHost';

export type StudentsTab = 'directory' | 'roster' | 'import' | 'credentials' | 'guardians';

interface StudentsScreenProps {
  school: WorkspaceSchool;
  activeTab: StudentsTab;
  initialSearch?: string;
  refreshToken: number;
  onChangeTab: (tab: StudentsTab) => void;
  onAccessFailure: (status: 'expired' | 'forbidden') => void;
}

export function StudentsScreen({
  school,
  activeTab,
  initialSearch = '',
  refreshToken,
  onChangeTab,
  onAccessFailure,
}: StudentsScreenProps) {
  const [query, setQuery] = useState(initialSearch);
  const [dni, setDni] = useState('');
  const [shift, setShift] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<StudentRecord | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [drawerMode, setDrawerMode] = useState<'view' | 'create' | 'edit' | 'deactivate'>('view');
  const [saving, setSaving] = useState(false);
  const [importYearId, setImportYearId] = useState<string>('');

  // Form state for create / edit / deactivate
  const [formCode, setFormCode] = useState('');
  const [formGiven, setFormGiven] = useState('');
  const [formFamily, setFormFamily] = useState('');
  const [formDocType, setFormDocType] = useState('DNI');
  const [formDocNum, setFormDocNum] = useState('');
  const [deactivateReason, setDeactivateReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearch) {
      setQuery(initialSearch);
    }
  }, [initialSearch]);

  const loadDirectory = useCallback(async () => {
    if (activeTab !== 'directory') return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentsList(school.id, {
        q: query.trim() || undefined,
        dni: dni.trim() || undefined,
        shift: shift || undefined,
        status: statusFilter || undefined,
      });
      setStudents(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el listado.');
    } finally {
      setLoading(false);
    }
  }, [school.id, activeTab, query, dni, shift, statusFilter]);

  useEffect(() => {
    if (activeTab !== 'directory') return;
    const t = window.setTimeout(() => {
      void loadDirectory();
    }, 180);
    return () => window.clearTimeout(t);
  }, [activeTab, loadDirectory, refreshToken]);

  // Load selected student's private photo
  useEffect(() => {
    if (!selected || !selected.photoAvailable) {
      setPhotoUrl(null);
      return;
    }
    const controller = new AbortController();
    fetchStudentPhoto(school.id, selected.id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setPhotoUrl(res?.url || null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhotoUrl(null);
      });
    return () => controller.abort();
  }, [school.id, selected]);

  function openCreateDrawer() {
    setSelected(null);
    setFormCode('');
    setFormGiven('');
    setFormFamily('');
    setFormDocType('DNI');
    setFormDocNum('');
    setFormError(null);
    setDrawerMode('create');
  }

  function openEditDrawer(st: StudentRecord) {
    setFormGiven(st.givenNames);
    setFormFamily(st.familyNames);
    setFormDocType(st.documentType || 'DNI');
    setFormDocNum(st.documentNumber || '');
    setFormError(null);
    setDrawerMode('edit');
  }

  async function handleSubmitCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const created = await createStudentRecord(school.id, {
        code: formCode.trim(),
        givenNames: formGiven.trim(),
        familyNames: formFamily.trim(),
        documentType: formDocNum.trim() ? formDocType : null,
        documentNumber: formDocNum.trim() || null,
      });
      setNotice(`Se registró a ${created.givenNames} ${created.familyNames}.`);
      setSelected(created);
      setDrawerMode('view');
      await loadDirectory();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al registrar estudiante.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFormError(null);
    try {
      const updated = await updateStudentRecord(school.id, selected.id, {
        givenNames: formGiven.trim(),
        familyNames: formFamily.trim(),
        documentType: formDocNum.trim() ? formDocType : null,
        documentNumber: formDocNum.trim() || null,
        expectedVersion: selected.version,
      });
      setNotice(`Datos actualizados para ${updated.givenNames} ${updated.familyNames}.`);
      setSelected(updated);
      setDrawerMode('view');
      await loadDirectory();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al guardar cambios.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await uploadStudentPhoto(school.id, selected.id, file);
      setPhotoUrl(res.url);
      setSelected({ ...selected, photoAvailable: true });
      setNotice('Fotografía actualizada correctamente.');
      await loadDirectory();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al subir fotografía.');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  }

  async function handleConfirmDeactivate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFormError(null);
    try {
      await deactivateStudentRecord(school.id, selected.id, deactivateReason.trim(), selected.version);
      setNotice(`Se desactivó a ${selected.givenNames} ${selected.familyNames} conservando su historial.`);
      setSelected(null);
      setDrawerMode('view');
      setDeactivateReason('');
      await loadDirectory();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo desactivar al estudiante.');
    } finally {
      setSaving(false);
    }
  }

  const tabs: Array<{ id: StudentsTab; label: string; icon: React.ReactNode }> = [
    { id: 'directory', label: 'Listado y fichas', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'roster', label: 'Padrón anual', icon: <UserCheck className="h-3.5 w-3.5" /> },
    { id: 'import', label: 'Importar Excel', icon: <FileSpreadsheet className="h-3.5 w-3.5" /> },
    { id: 'credentials', label: 'Carnets QR', icon: <IdCard className="h-3.5 w-3.5" /> },
    { id: 'guardians', label: 'Apoderados y vínculos', icon: <User className="h-3.5 w-3.5" /> },
  ];

  const drawerOpen = drawerMode === 'create' || selected !== null;

  return (
    <div className="mx-auto max-w-[1220px] space-y-6 pb-12">
      {/* Header + Gliding Frosted Glass Sub-Tabs */}
      <div className="flex flex-col justify-between gap-4 pt-1 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.03em] text-ink">
            Estudiantes
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Directorio, padrón anual, importación Excel, carnets QR y vínculos familiares.
          </p>
        </div>

        {activeTab === 'directory' && (
          <button
            type="button"
            onClick={openCreateDrawer}
            className="btn-shine-pro inline-flex items-center gap-2 self-start rounded-2xl bg-wine px-4 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-10px_rgba(122,36,58,0.5)] hover:bg-wine-hover sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar estudiante</span>
          </button>
        )}
      </div>

      {/* Gliding Segmented Glass Tabs */}
      <div className="glass-control inline-flex flex-wrap rounded-2xl p-1 gap-0.5" role="tablist">
        {tabs.map((tab) => {
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => onChangeTab(tab.id)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCurrent ? 'text-wine' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {isCurrent && (
                <motion.span
                  layoutId="students-subtab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_10px_-2px_rgba(72,18,34,0.14)]"
                />
              )}
              <span className="relative z-10">{tab.icon}</span>
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && activeTab === 'directory' && (
        <div
          role="status"
          className="glass-sheet flex items-center justify-between rounded-2xl px-5 py-3 text-xs font-medium text-emerald-900"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-ink-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB 1: Pure Native React Luminous Glass Directory */}
      {activeTab === 'directory' && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="glass-sheet overflow-hidden rounded-[24px]"
        >
          {/* Clean inline filter bar */}
          <div className="grid grid-cols-1 gap-3 border-b border-wine/[0.08] px-6 py-5 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.1fr_0.9fr_0.9fr]">
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre o código…"
                className="w-full rounded-xl border border-wine/12 bg-white/85 py-2.5 pr-3 pl-10 text-xs text-ink placeholder:text-ink-muted focus:border-wine focus:outline-none"
              />
            </label>
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                inputMode="numeric"
                maxLength={8}
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="Buscar por DNI…"
                className="w-full rounded-xl border border-wine/12 bg-white/85 py-2.5 pr-3 pl-10 text-xs text-ink placeholder:text-ink-muted focus:border-wine focus:outline-none"
              />
            </label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              aria-label="Filtrar por turno"
              className="rounded-xl border border-wine/12 bg-white/85 px-3 py-2.5 text-xs font-medium text-ink focus:border-wine focus:outline-none"
            >
              <option value="">Todos los turnos</option>
              <option value="morning">Mañana</option>
              <option value="afternoon">Tarde</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrar por estado"
              className="rounded-xl border border-wine/12 bg-white/85 px-3 py-2.5 text-xs font-medium text-ink focus:border-wine focus:outline-none"
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVE">Solo activos</option>
              <option value="INACTIVE">Solo inactivos</option>
            </select>
          </div>

          <div className="flex items-center justify-between border-b border-wine/[0.06] bg-white/40 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <span>Estudiante</span>
            <span className="tabular-nums">{students.length} registros</span>
          </div>

          {error ? (
            <div className="p-8 text-center text-sm text-rose-800">{error}</div>
          ) : loading ? (
            <div className="space-y-2.5 p-6">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-2xl bg-white/60" />
              ))}
            </div>
          ) : students.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-serif text-lg text-ink">No se encontraron estudiantes</p>
              <p className="mt-1 text-xs text-ink-muted">
                Ajusta los filtros o importa el padrón anual desde la pestaña Importar Excel.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-wine/[0.06]">
              {students.map((st) => {
                const isSelected = selected?.id === st.id && drawerMode !== 'create';
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelected(st);
                      setDrawerMode('view');
                      setFormError(null);
                    }}
                    className={`group grid w-full grid-cols-1 items-center gap-3 px-6 py-3.5 text-left transition-colors sm:grid-cols-[1.6fr_0.9fr_0.7fr_auto] ${
                      isSelected ? 'bg-wine-soft/75' : 'hover:bg-white/75'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wine-soft text-xs font-bold text-wine">
                        {(st.givenNames[0] || '') + (st.familyNames[0] || '')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink group-hover:text-wine">
                          {st.familyNames}, {st.givenNames}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {st.documentNumber
                            ? `${st.documentType || 'DNI'} ${st.documentNumber}`
                            : 'Sin documento registrado'}
                          {st.photoAvailable ? ' · Foto verificada' : ''}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-medium text-ink-secondary tabular-nums">
                      {st.code}
                    </span>

                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          st.active
                            ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80'
                            : 'bg-subtle text-ink-muted'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            st.active ? 'bg-emerald-500' : 'bg-ink-muted'
                          }`}
                        />
                        {st.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>

                    <ChevronRight className="hidden h-4 w-4 text-ink-muted/70 transition-transform group-hover:translate-x-1 group-hover:text-wine sm:block" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2 border-t border-wine/[0.06] bg-white/40 px-6 py-3 text-[11.5px] text-ink-muted">
            <Lock className="h-3.5 w-3.5 text-wine/70" />
            Las fotografías privadas se muestran únicamente a las personas autorizadas.
          </div>
        </motion.section>
      )}

      {/* TAB 2..5: Seamlessly mounted inside the exact same React Luminous Glass shell */}
      {activeTab === 'roster' && (
        <WorkspaceModuleHost
          moduleKey="roster"
          school={school}
          role="ADMIN"
          refreshToken={refreshToken}
          onAccessFailure={onAccessFailure}
          onOpenStudent={(code) => {
            setQuery(code);
            onChangeTab('directory');
          }}
          onOpenImport={(yearId) => {
            setImportYearId(yearId || '');
            onChangeTab('import');
          }}
        />
      )}
      {activeTab === 'import' && (
        <WorkspaceModuleHost
          moduleKey="imports"
          school={school}
          role="ADMIN"
          refreshToken={refreshToken}
          initialYearId={importYearId}
          onAccessFailure={onAccessFailure}
          onBackToRoster={() => onChangeTab('roster')}
        />
      )}
      {activeTab === 'credentials' && (
        <WorkspaceModuleHost
          moduleKey="credentials"
          school={school}
          role="ADMIN"
          refreshToken={refreshToken}
          onAccessFailure={onAccessFailure}
        />
      )}
      {activeTab === 'guardians' && (
        <WorkspaceModuleHost
          moduleKey="families"
          school={school}
          role="ADMIN"
          refreshToken={refreshToken}
          onAccessFailure={onAccessFailure}
        />
      )}

      {/* Frosted Slide-Over Student Detail / Create / Edit Drawer */}
      <AnimatePresence>
        {drawerOpen && activeTab === 'directory' && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!saving) {
                  setSelected(null);
                  setDrawerMode('view');
                }
              }}
              className="fixed inset-0 bg-[#1e1216]/35 backdrop-blur-[3px]"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="glass-drawer relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-white/85 shadow-[-20px_0_60px_-15px_rgba(52,11,23,0.2)]"
            >
              <div className="flex items-center justify-between border-b border-wine/10 px-6 py-5">
                <h2 className="font-serif text-xl font-medium text-ink">
                  {drawerMode === 'create'
                    ? 'Nuevo estudiante'
                    : drawerMode === 'edit'
                      ? 'Editar estudiante'
                      : drawerMode === 'deactivate'
                        ? 'Desactivar estudiante'
                        : 'Ficha del estudiante'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (!saving) {
                      setSelected(null);
                      setDrawerMode('view');
                    }
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-wine-soft hover:text-wine"
                  aria-label="Cerrar panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                {formError && (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
                    {formError}
                  </div>
                )}

                {drawerMode === 'view' && selected && (
                  <div className="space-y-6">
                    <div className="flex flex-col items-center text-center">
                      <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-white bg-wine-soft shadow-md">
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt="Fotografía del estudiante"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-serif text-2xl font-medium text-wine">
                            {(selected.givenNames[0] || '') + (selected.familyNames[0] || '')}
                          </div>
                        )}
                      </div>
                      <h3 className="mt-4 font-serif text-2xl font-medium text-ink">
                        {selected.givenNames} {selected.familyNames}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-ink-muted">{selected.code}</p>
                    </div>

                    <dl className="divide-y divide-wine/8 rounded-2xl border border-wine/10 bg-white/75 px-4 text-xs">
                      <div className="flex justify-between py-3.5">
                        <dt className="text-ink-muted">Estado</dt>
                        <dd className="font-semibold text-ink">
                          {selected.active ? 'Activo' : 'Inactivo'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3.5">
                        <dt className="text-ink-muted">Documento</dt>
                        <dd className="font-mono font-semibold text-ink">
                          {selected.documentNumber
                            ? `${selected.documentType || 'DNI'} · ${selected.documentNumber}`
                            : 'No registrado'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3.5">
                        <dt className="text-ink-muted">Fotografía</dt>
                        <dd className="font-semibold text-ink">
                          {selected.photoAvailable ? 'Registrada' : 'Sin fotografía'}
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(selected)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-wine px-4 py-2.5 text-xs font-semibold text-white hover:bg-wine-hover"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Editar datos</span>
                      </button>

                      <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-wine/15 bg-white px-4 py-2.5 text-xs font-semibold text-ink hover:border-wine/40 hover:text-wine">
                        <Camera className="h-3.5 w-3.5" />
                        <span>
                          {saving
                            ? 'Subiendo fotografía…'
                            : selected.photoAvailable
                              ? 'Cambiar fotografía'
                              : 'Subir fotografía'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handlePhotoUpload(e)}
                          disabled={saving}
                          className="hidden"
                        />
                      </label>

                      {selected.active && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeactivateReason('');
                            setFormError(null);
                            setDrawerMode('deactivate');
                          }}
                          className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-rose-800 hover:underline"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>Desactivar en el sistema</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {(drawerMode === 'create' || drawerMode === 'edit') && (
                  <form
                    onSubmit={drawerMode === 'create' ? handleSubmitCreate : handleSubmitEdit}
                    className="space-y-4"
                  >
                    {drawerMode === 'create' && (
                      <label className="block text-xs font-semibold text-ink-secondary">
                        Código del estudiante
                        <input
                          required
                          value={formCode}
                          onChange={(e) => setFormCode(e.target.value)}
                          placeholder="Ej. EST-2026-061"
                          className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                        />
                      </label>
                    )}
                    <label className="block text-xs font-semibold text-ink-secondary">
                      Nombres
                      <input
                        required
                        value={formGiven}
                        onChange={(e) => setFormGiven(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-secondary">
                      Apellidos
                      <input
                        required
                        value={formFamily}
                        onChange={(e) => setFormFamily(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs font-semibold text-ink-secondary">
                        Tipo doc.
                        <select
                          value={formDocType}
                          onChange={(e) => setFormDocType(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white px-3 py-2.5 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                        >
                          <option value="DNI">DNI</option>
                          <option value="CE">CE</option>
                          <option value="PASSPORT">Pasaporte</option>
                        </select>
                      </label>
                      <label className="block text-xs font-semibold text-ink-secondary">
                        Número
                        <input
                          value={formDocNum}
                          onChange={(e) => setFormDocNum(e.target.value)}
                          placeholder="Opcional"
                          className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                        />
                      </label>
                    </div>
                    <div className="flex gap-2.5 pt-4">
                      <button
                        type="button"
                        onClick={() => (selected ? setDrawerMode('view') : setSelected(null))}
                        className="flex-1 rounded-xl border border-wine/15 bg-white py-2.5 text-xs font-semibold text-ink"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 rounded-xl bg-wine py-2.5 text-xs font-semibold text-white hover:bg-wine-hover disabled:opacity-50"
                      >
                        {saving ? 'Guardando…' : 'Guardar'}
                      </button>
                    </div>
                  </form>
                )}

                {drawerMode === 'deactivate' && selected && (
                  <form onSubmit={handleConfirmDeactivate} className="space-y-4">
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      Al desactivar a <strong>{selected.givenNames} {selected.familyNames}</strong>, dejará de aparecer en nuevas listas QR pero su historial previo de asistencia permanecerá intacto.
                    </p>
                    <label className="block text-xs font-semibold text-ink-secondary">
                      Motivo de desactivación
                      <textarea
                        required
                        minLength={5}
                        rows={3}
                        value={deactivateReason}
                        onChange={(e) => setDeactivateReason(e.target.value)}
                        placeholder="Indica el motivo institucional…"
                        className="mt-1.5 w-full rounded-xl border border-wine/15 bg-white p-3 text-sm font-normal text-ink focus:border-wine focus:outline-none"
                      />
                    </label>
                    <div className="flex gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setDrawerMode('view')}
                        className="flex-1 rounded-xl border border-wine/15 bg-white py-2.5 text-xs font-semibold text-ink"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 rounded-xl bg-rose-700 py-2.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        {saving ? 'Procesando…' : 'Confirmar baja'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
