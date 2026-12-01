'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { DoorOpen, X } from 'lucide-react';
import type { RoomAssignment, StructureItem, Year } from '@/server/contracts/dtos/structure';
import { changeSummary, editorForm, validateDraft, type Draft, type Editor } from './structure-editor';
import {
  accessFailure, catalogPages, currentAssignment, dateLabel, identifyFailure, isActive, itemName, readDay, structureAction,
  structureField, structureMessage, structurePrimary, structureRow, structureSecondary,
  type AccessFailure, type CatalogKind, type StructureChange, type StructureClient, type StructureData, type StructureOperation,
} from './structure-model';

export type StructurePanel =
  | { mode: 'section'; section: StructureItem; year: Year }
  | { mode: 'record'; item: StructureItem }
  | { mode: 'edit'; editor: Editor };

interface Props {
  initialPanel: StructurePanel;
  data: StructureData;
  assignments: RoomAssignment[];
  day: string;
  client: StructureClient;
  onClose: () => void;
  onRefresh: () => void;
  onAccessFailure: (state: AccessFailure) => void;
}

const softStatus = 'inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold';
const green = softStatus + ' bg-[#ebf5ee] text-[#1f5432]';
const neutral = softStatus + ' bg-tint text-ink-secondary';

function Facts({ items }: { items: Array<[string, string]> }) {
  return <dl className="divide-y divide-hairline">
    {items.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(6.25rem,35%)_minmax(0,1fr)] gap-3 py-3">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words text-[15px] font-medium text-ink">{value}</dd>
    </div>)}
  </dl>;
}

interface Review {
  change: StructureChange;
  operation: StructureOperation;
}

export function StructureOverlay({ initialPanel, data, assignments, day, client, onClose, onRefresh, onAccessFailure }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const reducedMotion = useReducedMotion();
  const [panel, setPanel] = useState(initialPanel);
  const [back, setBack] = useState<Exclude<StructurePanel, { mode: 'edit' }>>();
  const [draft, setDraft] = useState<Draft>(() => initialPanel.mode === 'edit' ? editorForm(initialPanel.editor, data).initial : {});
  const [review, setReview] = useState<Review>();
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retryOnly, setRetryOnly] = useState(false);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const form = panel.mode === 'edit' ? editorForm(panel.editor, data) : undefined;

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [panel, review, success]);

  function openEditor(editor: Editor) {
    if (panel.mode !== 'edit') setBack(panel);
    setPanel({ mode: 'edit', editor });
    setDraft(editorForm(editor, data).initial);
    setError('');
  }

  function cancelEditor() {
    if (!back || refreshRequired) {
      if (refreshRequired) onRefresh();
      dialog.current?.close();
      return;
    }
    setError('');
    setPanel(back);
    setBack(undefined);
  }

  function prepareReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    const values = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()]));
    const validation = validateDraft(form, values);
    if (validation) {
      setError(validation);
      return;
    }
    try {
      const change = form.change(values);
      const operation = client.operation(change.method, change.path, change.body, change.query);
      setReview({ change, operation });
      setError('');
    } catch {
      setError('No se pudo preparar la operación. Actualiza la página y vuelve a intentar.');
    }
  }

  async function commit() {
    if (!review || busy.current || refreshRequired) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await review.operation.run();
      setRetryOnly(false);
      setSuccess(true);
      onRefresh();
    } catch (cause) {
      const state = accessFailure(cause);
      if (state) {
        onAccessFailure(state);
        return;
      }
      const { ambiguous, code } = identifyFailure(cause);
      setRetryOnly(Boolean(ambiguous));
      if (!ambiguous && !['ROOM_OCCUPIED', 'STRUCTURE_DUPLICATE', 'VALIDATION_ERROR', 'INVALID_REQUEST'].includes(code ?? '')) {
        setRefreshRequired(true);
      }
      setError(structureMessage(cause));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  let title;
  let description;
  let content;
  let actions;
  if (success) {
    title = 'Cambios guardados';
    description = 'El servidor confirmó el guardado.';
    content = <div className="mt-2 grid justify-items-center text-center" role="status">
      <span className="grid size-[58px] place-items-center rounded-full border border-[#c1dec8] bg-[#ebf5ee] text-[#1f5432]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <motion.path d="m5 12 4 4L19 6" initial={reducedMotion ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }} />
        </svg>
      </span>
    </div>;
    actions = <button type="button" className={structurePrimary} onClick={() => dialog.current?.close()}>Listo</button>;
  } else if (review && form) {
    title = 'Revisar cambios';
    description = form.title + ' · ' + form.description;
    content = <Facts items={changeSummary(review.change, data)} />;
    actions = refreshRequired
      ? <button type="button" className={structurePrimary} onClick={cancelEditor}>Cerrar y actualizar</button>
      : <>
        {!retryOnly && <button type="button" className={structureSecondary} disabled={saving}
          onClick={() => { setReview(undefined); setError(''); }}>Volver a editar</button>}
        <button type="button" className={structurePrimary} disabled={saving} onClick={commit}>
          {saving ? 'Guardando…' : retryOnly ? 'Reintentar la misma operación' : 'Confirmar y guardar'}
        </button>
      </>;
  } else if (form) {
    title = form.title;
    description = form.description;
    content = <form id={id + '-form'} onSubmit={prepareReview} className="grid gap-4">
      {form.fields(draft).map((item) => {
        const setValue = (value: string) => setDraft((current) => ({
          ...current, ...(item.key === 'levelId' ? { gradeId: '', shiftId: '' } : {}), [item.key]: value,
        }));
        const props = { value: draft[item.key] ?? '', required: item.required, className: structureField };
        return <label key={item.key} className="grid gap-1.5 text-sm font-semibold text-ink-secondary">
          {item.title}
          {item.options ? <select {...props} onChange={(event) => setValue(event.target.value)}>
            <option value="">Selecciona una opción</option>
            {item.options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select> : item.kind === 'reason'
            ? <textarea {...props} rows={3} minLength={10} maxLength={item.maxLength} onChange={(event) => setValue(event.target.value)} />
            : <input {...props} type={item.kind === 'date' ? 'date' : 'text'} maxLength={item.maxLength} onChange={(event) => setValue(event.target.value)} />}
        </label>;
      })}
    </form>;
    actions = <>
      <button type="button" className={structureSecondary} onClick={cancelEditor}>{back ? 'Volver' : 'Cancelar'}</button>
      <button type="submit" form={id + '-form'} className={structurePrimary}>Revisar datos</button>
    </>;
  } else if (panel.mode === 'section') {
    const { section, year } = panel;
    const grade = data.catalogs.GRADE.find((item) => item.id === section.parentId);
    const level = itemName(data, 'LEVEL', grade?.parentId);
    const canEdit = year.status !== 'CLOSED';
    const current = currentAssignment(assignments, section.id, readDay(year, day));
    const records = assignments.filter((entry) => entry.sectionId === section.id)
      .sort((left, right) => right.validFrom.localeCompare(left.validFrom));
    const canSchedule = current?.validTo && current.validTo < year.endDate;
    const roomsAvailable = data.catalogs.ROOM.some(isActive);
    const defaultStart = day < year.startDate ? year.startDate : day;
    title = section.name;
    description = level + ' · ' + year.name;
    content = <>
      <Facts items={[
        ['Nivel', level], ['Grado', grade?.name ?? 'No disponible'], ['Turno', itemName(data, 'SHIFT', section.shiftId)],
        ['Estado', isActive(section) ? 'Activa' : 'Inactiva'],
      ]} />
      {canEdit && <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={structureSecondary} onClick={() => openEditor({ type: 'rename', item: section })}>Editar nombre</button>
        <button type="button" className={structureSecondary} onClick={() => openEditor({ type: 'toggle', item: section })}>
          {isActive(section) ? 'Desactivar sección' : 'Reactivar sección'}
        </button>
      </div>}
      <section className="mt-6 border-t border-hairline pt-5">
        <h3 className="text-base font-semibold">Asignaciones de salón</h3>
        <p className="mt-1.5 text-sm text-ink-secondary">La sección conserva su historial al cambiar de salón.</p>
        {records.length ? <ul className="mt-2">
          {records.map((entry) => <li key={entry.id} className={structureRow + ' flex items-center justify-between gap-3 px-2 py-3'}>
            <div className="min-w-0">
              <strong className="break-words text-[15px]">{itemName(data, 'ROOM', entry.roomId)}</strong>
              <p className="mt-0.5 text-sm tabular-nums text-ink-muted">{dateLabel(entry.validFrom)}{entry.validTo ? ' – ' + dateLabel(entry.validTo) : ' · Sin fecha de fin'}</p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <span className={entry === current && canEdit ? green : neutral}>
                {entry === current ? canEdit ? 'Vigente' : 'Al cierre' : !entry.endedAt && entry.validFrom > day ? 'Programada' : 'Finalizada'}
              </span>
              {canEdit && !entry.endedAt && entry !== current && <button type="button" className={structureSecondary}
                onClick={() => openEditor({ type: 'finish', assignment: entry })}>Finalizar</button>}
            </div>
          </li>)}
        </ul> : <p className="mt-4 text-sm text-ink-muted">Esta sección todavía no tiene un salón asignado.</p>}
        {canEdit && isActive(section) && !roomsAvailable && <p className="mt-4 text-sm text-ink-secondary">Agrega un salón para poder asignarlo a esta sección.</p>}
      </section>
    </>;
    actions = <>
      {canEdit && current && <button type="button" className={canSchedule && isActive(section) ? structureSecondary : structurePrimary}
        onClick={() => openEditor({ type: 'finish', assignment: current })}>Finalizar asignación</button>}
      {canEdit && isActive(section) && !roomsAvailable && <button type="button" className={structurePrimary}
        onClick={() => openEditor({ type: 'new-record', kind: 'ROOM' })}>Agregar salón</button>}
      {canEdit && isActive(section) && roomsAvailable && (!current || canSchedule) && <button type="button" className={structurePrimary}
        onClick={() => openEditor({
          type: 'assign', section, start: current?.validTo
            ? new Date(Date.parse(current.validTo + 'T00:00:00Z') + 86_400_000).toISOString().slice(0, 10)
            : defaultStart,
        })}><DoorOpen size={17} aria-hidden="true" />{current ? 'Programar salón' : 'Asignar salón'}</button>}
    </>;
  } else if (panel.mode === 'record') {
    const { item } = panel;
    title = item.name;
    description = catalogPages[item.kind as CatalogKind].title;
    content = <Facts items={[
      ['Nombre', item.name], ['Código', item.code ?? 'Sin código'], ['Estado', isActive(item) ? 'Activo' : 'Inactivo'],
      ...((item.kind === 'GRADE' || item.kind === 'SHIFT') ? [['Nivel', itemName(data, 'LEVEL', item.parentId)] as [string, string]] : []),
    ]} />;
    actions = <>
      <button type="button" className={structureSecondary} onClick={() => openEditor({ type: 'toggle', item })}>
        {isActive(item) ? 'Desactivar' : 'Reactivar'}
      </button>
      <button type="button" className={structurePrimary} onClick={() => openEditor({ type: 'rename', item })}>Editar nombre</button>
    </>;
  }

  function close() {
    if (busy.current || retryOnly) return;
    if (refreshRequired) onRefresh();
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} aria-labelledby={id + '-title'} aria-describedby={id + '-description'} aria-busy={saving}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-[33rem] overflow-hidden border-l border-hairline bg-surface p-0 text-ink shadow-[0_10px_35px_rgba(25,25,25,0.16)] backdrop:bg-[#2c2020]/36 backdrop:backdrop-blur-[2px]">
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <h2 id={id + '-title'} tabIndex={-1} ref={heading} className="break-words font-serif text-[1.7rem] leading-tight font-semibold outline-none">
              {title}
            </h2>
            <p id={id + '-description'} className="mt-1.5 break-words text-sm text-ink-secondary">{description}</p>
          </div>
          <button type="button" aria-label="Cerrar panel" className={structureAction + ' size-11 shrink-0 p-0 text-ink-muted enabled:hover:bg-tint'}
            disabled={saving || retryOnly} onClick={close}><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          {content}
          {error && <p role="alert" className="mt-4 rounded-lg border border-[#eccda1] bg-[#fdf3e3] px-3 py-2 text-sm text-[#784a0f]">{error}</p>}
        </div>
        {actions && <footer className="flex flex-wrap justify-end gap-2.5 border-t border-hairline bg-tint px-5 py-4 sm:px-7">{actions}</footer>}
      </div>
    </dialog>
  );
}
