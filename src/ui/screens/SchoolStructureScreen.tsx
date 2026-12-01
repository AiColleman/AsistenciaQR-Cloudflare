'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { CalendarDays, DoorOpen, Plus, Search } from 'lucide-react';
import type { RoomAssignment, StructureItem } from '@/server/contracts/dtos/structure';
import type { WorkspaceSchool } from '@/ui/lib/workspace-api';
import { StructureOverlay, type StructurePanel } from './structure/StructureOverlay';
import {
  accessFailure, catalogPages, createStructureClient, currentAssignment, dateLabel, isActive, itemName, readDay, searchKey,
  sectionCount, selectStructureYear, structureField, structureLink, structureMessage, structurePrimary,
  structureRow, structureSecondary, yearStatuses, type AccessFailure, type CatalogPage, type StructureData,
} from './structure/structure-model';

interface Props {
  school: WorkspaceSchool;
  refreshToken: number;
  onAccessFailure: (state: AccessFailure) => void;
}

type Read<T> = { stamp: string; data?: T; error?: string };
const chip = 'inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold';
const good = chip + ' bg-[#ebf5ee] text-[#1f5432]';
const pending = chip + ' bg-[#fdf3e3] text-[#784a0f]';
const muted = chip + ' bg-tint text-ink-secondary';
const cell = 'min-w-0 break-words md:px-3 md:py-2.5';

type SectionRow = { section: StructureItem; assignment?: RoomAssignment };

function Notice({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return <div role={onRetry ? 'alert' : 'status'} className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-4 text-sm text-ink-secondary">
    <p>{text}</p>
    {onRetry && <button type="button" onClick={onRetry} className={structureSecondary}>Reintentar</button>}
  </div>;
}

function Catalogs({ data, page, setPage, canEdit, onOpen, onYear }: {
  data: StructureData; page: CatalogPage; setPage: (page: CatalogPage) => void; canEdit: boolean;
  onOpen: (panel: StructurePanel) => void; onYear: (yearId: string) => void;
}) {
  const info = catalogPages[page];
  const institution = page === 'institution';
  const records = page === 'years' || page === 'institution' ? [] : data.catalogs[page];
  const levels = page === 'GRADE' || page === 'SHIFT';
  function add() {
    if (page === 'institution') onOpen({ mode: 'edit', editor: { type: 'institution', config: data.config } });
    else if (page === 'years') onOpen({ mode: 'edit', editor: { type: 'year' } });
    else onOpen({ mode: 'edit', editor: { type: 'new-record', kind: page } });
  }
  return <section className="precision-surface grid min-w-0 overflow-hidden rounded-2xl lg:grid-cols-12" aria-labelledby="structure-catalog-title">
    <nav aria-label="Catálogos escolares" className="flex flex-wrap content-start gap-1 border-b border-hairline bg-tint px-3 py-3 lg:col-span-3 lg:flex-col lg:border-r lg:border-b-0 lg:py-5">
      {(Object.keys(catalogPages) as CatalogPage[]).map((key) => <button type="button" key={key}
        aria-pressed={page === key} onClick={() => setPage(key)}
        className={structureLink + ' justify-start whitespace-normal text-left aria-pressed:bg-wine/10 aria-pressed:text-wine'}>
        {catalogPages[key].title}
      </button>)}
    </nav>
    <div className="min-w-0 lg:col-span-9">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 py-5 lg:px-6">
        <div className="min-w-0">
          <h2 id="structure-catalog-title" className="text-xl font-semibold text-ink">{info.title}</h2>
          <p className="mt-1 text-sm text-ink-secondary">{info.description}</p>
        </div>
        <button type="button" aria-haspopup="dialog" onClick={add} disabled={!canEdit} className={structurePrimary}>
          {!institution && <Plus size={17} aria-hidden="true" />}{institution ? 'Editar datos' : 'Agregar ' + info.item}
        </button>
      </header>
      {institution ? <dl className="divide-y divide-hairline border-t border-hairline px-5 lg:px-6">
        {[['Nombre', data.config.name], ['Contacto de soporte', data.config.supportContact || 'Sin contacto'], ['Zona horaria', data.config.timezone]].map(([label, value]) =>
          <div key={label} className="grid grid-cols-[minmax(6.5rem,34%)_minmax(0,1fr)] gap-3 py-3">
            <dt className="text-sm text-ink-muted">{label}</dt><dd className="break-words text-[15px] font-medium">{value}</dd>
          </div>)}
      </dl> : (page === 'years' ? data.years.length : records.length) ? (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="hidden border-y border-hairline bg-tint text-xs text-ink-secondary md:table-header-group">
            <tr><th scope="col" className="w-[33%] px-5 py-3">Nombre</th>
              <th scope="col" className="w-[34%] px-3 py-3">{page === 'years' ? 'Período' : levels ? 'Nivel' : 'Código'}</th>
              <th scope="col" className="w-[14%] px-3 py-3">Estado</th><th scope="col" className="text-right"><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody className="block md:table-row-group">
            {page === 'years' ? data.years.map((year) => (
              <tr key={year.id} className={structureRow + ' grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-5 py-3 md:table-row'}>
                <td className={cell + ' text-[15px] font-semibold md:px-5'}>{year.name}</td>
                <td className={cell + ' order-3 text-ink-muted tabular-nums'}>{dateLabel(year.startDate)} – {dateLabel(year.endDate)}</td>
                <td className={cell}><span className={year.status === 'OPEN' || year.status === 'ACTIVE' ? good : muted}>{yearStatuses[year.status]}</span></td>
                <td className="order-4 text-right md:pr-4">
                  {year.status === 'CLOSED'
                    ? <button type="button" onClick={() => onYear(year.id)} className={structureLink}>Ver secciones</button>
                    : <button type="button" aria-haspopup="dialog" disabled={!canEdit} onClick={() => onOpen({ mode: 'edit', editor: { type: 'year', year } })} className={structureLink}>Editar</button>}
                </td>
              </tr>
            )) : records.map((item) => <tr key={item.id} className={structureRow + ' grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-5 py-3 md:table-row'}>
              <td className={cell + ' text-[15px] font-semibold md:px-5'}>{item.name}</td>
              <td className={cell + ' order-3 text-ink-muted'}>{levels ? itemName(data, 'LEVEL', item.parentId) : item.code || '—'}</td>
              <td className={cell}><span className={isActive(item) ? good : muted}>{isActive(item) ? 'Activo' : 'Inactivo'}</span></td>
              <td className="order-4 text-right md:pr-4"><button type="button" aria-haspopup="dialog" disabled={!canEdit} className={structureLink}
                onClick={() => onOpen({ mode: 'record', item })}>Ver registro</button></td>
            </tr>)}
          </tbody>
        </table>
      ) : <Notice text="Todavía no hay registros en este catálogo." />}
    </div>
  </section>;
}

export function SchoolStructureScreen({ school, refreshToken, onAccessFailure }: Props) {
  const client = useMemo(() => createStructureClient(school.id), [school.id]);
  const [revision, setRevision] = useState(0);
  const [dataRead, setDataRead] = useState<Read<StructureData>>();
  const [roomRead, setRoomRead] = useState<Read<RoomAssignment[]> & { yearId: string }>();
  const [yearId, setYearId] = useState('');
  const [view, setView] = useState<'sections' | 'catalogs'>('sections');
  const [catalog, setCatalog] = useState<CatalogPage>('ROOM');
  const [query, setQuery] = useState('');
  const [levelId, setLevelId] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [missingOnly, setMissingOnly] = useState(false);
  const [panel, setPanel] = useState<StructurePanel>();
  const day = school.day;
  const stamp = refreshToken + ':' + revision;
  const data = dataRead?.data;
  const year = data ? selectStructureYear(data.years, yearId, day) : undefined;
  const activeYearId = year?.id;

  function refresh() {
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    const request = new AbortController();
    client.load(request.signal).then((result) => {
      if (!request.signal.aborted) setDataRead({ stamp, data: result });
    }).catch((cause: unknown) => {
      if (request.signal.aborted) return;
      const state = accessFailure(cause);
      if (state) onAccessFailure(state);
      else setDataRead((previous) => ({ stamp, data: previous?.data, error: structureMessage(cause) }));
    });
    return () => request.abort();
  }, [client, stamp, onAccessFailure]);

  useEffect(() => {
    if (!activeYearId) return;
    const request = new AbortController();
    client.assignments(activeYearId, request.signal).then((result) => {
      if (!request.signal.aborted) setRoomRead({ stamp, yearId: activeYearId, data: result });
    }).catch((cause: unknown) => {
      if (request.signal.aborted) return;
      const state = accessFailure(cause);
      if (state) onAccessFailure(state);
      else setRoomRead((previous) => ({
        stamp, yearId: activeYearId, data: previous?.yearId === activeYearId ? previous.data : undefined, error: structureMessage(cause),
      }));
    });
    return () => request.abort();
  }, [client, activeYearId, stamp, onAccessFailure]);

  const roomsForYear = roomRead?.yearId === activeYearId ? roomRead : undefined;
  const assignments = roomsForYear?.data ?? [];
  const dataReady = dataRead?.stamp === stamp && !dataRead.error;
  const roomsReady = roomsForYear?.stamp === stamp && !roomsForYear.error;
  const dataError = dataRead?.stamp === stamp ? dataRead.error : undefined;
  const roomError = roomsForYear?.stamp === stamp ? roomsForYear.error : undefined;
  const sections = data && year ? data.catalogs.SECTION.filter((entry) => entry.academicYearId === year.id) : [];
  const grades = data?.catalogs.GRADE ?? [];
  const levelOf = (section: StructureItem) => grades.find((grade) => grade.id === section.parentId)?.parentId;
  const rows = year ? sections.map((section): SectionRow => ({
    section, assignment: currentAssignment(assignments, section.id, readDay(year, day)),
  })) : [];
  const canPickMissing = Boolean(roomsForYear?.data);
  const missing = canPickMissing ? rows.filter(({ section, assignment }) => isActive(section) && !assignment).length : 0;
  const visible = rows.filter(({ section, assignment }) => (
    (!levelId || levelOf(section) === levelId) && (!gradeId || section.parentId === gradeId) &&
    (!missingOnly || (isActive(section) && !assignment)) &&
    searchKey([section.name, data && itemName(data, 'LEVEL', levelOf(section)), assignment && data && itemName(data, 'ROOM', assignment.roomId)].filter(Boolean).join(' '))
      .includes(searchKey(query))
  ));
  const groups = new Map<string, SectionRow[]>();
  for (const level of data?.catalogs.LEVEL ?? []) groups.set(level.id, []);
  for (const row of visible) {
    const key = levelOf(row.section) ?? '';
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  const changeYear = (id: string) => {
    setYearId(id);
    setGradeId('');
    setLevelId('');
    setQuery('');
    setMissingOnly(false);
    setView('sections');
  };

  return <div className="mx-auto w-full min-w-0 max-w-[1360px] space-y-5 pb-12">
    <header className="grid items-end gap-4 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <h1 className="font-serif text-[2rem] leading-tight tracking-[-0.03em] text-ink sm:text-[2.5rem]">Estructura escolar</h1>
        <p className="mt-1.5 text-[15px] text-ink-secondary">
          {view === 'sections' ? 'Organiza las secciones del año escolar y asigna sus salones.' : 'Mantén los datos que utilizan las secciones y el control de Puerta.'}
        </p>
      </div>
      {view === 'sections' && year && data && <label className="grid max-w-sm min-w-0 gap-1.5 text-sm font-semibold text-ink-secondary lg:col-span-4 lg:justify-self-end">
        Año escolar
        <select value={year.id} onChange={(event) => changeYear(event.target.value)} className={structureField}>
          {data.years.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {yearStatuses[entry.status]}</option>)}
        </select>
      </label>}
    </header>
    {data && <nav aria-label="Vistas de Estructura escolar" className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={view === 'sections'} onClick={() => setView('sections')}
        className={structureLink + ' aria-pressed:bg-wine/10'}>Secciones del año</button>
      <button type="button" aria-pressed={view === 'catalogs'} onClick={() => setView('catalogs')}
        className={structureLink + ' aria-pressed:bg-wine/10'}>Catálogos escolares</button>
    </nav>}
    {dataError && <div className="precision-surface overflow-hidden rounded-2xl"><Notice text={dataError} onRetry={refresh} /></div>}
    {!data && !dataError && <div className="precision-surface overflow-hidden rounded-2xl"><Notice text="Cargando estructura escolar…" /></div>}
    {data && view === 'catalogs' && <Catalogs data={data} page={catalog} setPage={setCatalog} canEdit={dataReady} onOpen={setPanel} onYear={changeYear} />}
    {data && view === 'sections' && (
      <section className="precision-surface overflow-hidden rounded-2xl" aria-labelledby="structure-section-title">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <h2 id="structure-section-title" className="text-xl font-semibold text-ink">Secciones del año</h2>
            {year && <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
              <span className="tabular-nums">{dateLabel(year.startDate)} – {dateLabel(year.endDate)}</span>
              <span className={year.status === 'OPEN' || year.status === 'ACTIVE' ? good : muted}>{yearStatuses[year.status]}</span>
            </div>}
          </div>
          {year ? <button type="button" aria-haspopup="dialog" className={structurePrimary} disabled={!dataReady || year.status === 'CLOSED'}
            onClick={() => setPanel({ mode: 'edit', editor: { type: 'new-section', year } })}>
            <Plus size={17} aria-hidden="true" />Crear sección
          </button> : <button type="button" className={structureSecondary} onClick={() => { setCatalog('years'); setView('catalogs'); }}>Ver años escolares</button>}
        </div>
        {year?.status === 'CLOSED' && <p className="mx-5 mb-4 flex items-start gap-2 rounded-lg bg-tint px-3 py-2.5 text-sm text-ink-secondary sm:mx-6">
          <CalendarDays size={17} className="mt-0.5 shrink-0 text-wine" aria-hidden="true" />Año cerrado. Puedes consultar las secciones y el historial de salones.
        </p>}
        {year && <div className="grid grid-cols-2 gap-2 px-5 pb-4 sm:px-6 lg:grid-cols-12">
          <label className="relative col-span-2 lg:col-span-5">
            <span className="sr-only">Buscar sección o salón</span><Search size={16} className="pointer-events-none absolute top-3.5 left-3 text-ink-muted lg:top-3" aria-hidden="true" />
            <input type="search" value={query} placeholder="Buscar sección o salón" onChange={(event) => setQuery(event.target.value)} className={structureField + ' pl-9'} />
          </label>
          <label className="min-w-0 lg:col-span-2">
            <span className="sr-only">Nivel</span>
            <select className={structureField} value={levelId} onChange={(event) => { setLevelId(event.target.value); setGradeId(''); }}>
              <option value="">Todos los niveles</option>
              {data.catalogs.LEVEL.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
            </select>
          </label>
          <label className="min-w-0 lg:col-span-3">
            <span className="sr-only">Grado</span>
            <select className={structureField} value={gradeId} onChange={(event) => setGradeId(event.target.value)}>
              <option value="">Todos los grados</option>
              {grades.filter((entry) => !levelId || entry.parentId === levelId).map((entry) => <option key={entry.id} value={entry.id}>
                {entry.name}{levelId ? '' : ' · ' + itemName(data, 'LEVEL', entry.parentId)}
              </option>)}
            </select>
          </label>
          <button type="button" aria-pressed={missingOnly} disabled={!canPickMissing} onClick={() => setMissingOnly((current) => !current)}
            className={structureSecondary + ' justify-self-start aria-pressed:border-wine/40 aria-pressed:bg-wine/8 lg:col-span-2 lg:justify-self-stretch'}>
            <DoorOpen size={16} aria-hidden="true" />Sin salón{canPickMissing && <span className="rounded bg-tint px-1.5 text-xs tabular-nums">{missing}</span>}
          </button>
        </div>}
        {roomError && <Notice text={roomError} onRetry={refresh} />}
        {year && !roomsReady && !roomError && <Notice text="Cargando las asignaciones de salón…" />}
        {!year ? <Notice text="Agrega un año escolar para organizar las secciones." />
          : !visible.length ? <Notice text={sections.length ? 'No se encontraron secciones para estos filtros.' : 'Este año todavía no tiene secciones.'} />
          : (
            <table className="w-full table-fixed text-left text-sm">
              <colgroup className="hidden md:table-column-group"><col className="w-[18%]" /><col className="w-[16%]" /><col className="w-[24%]" /><col className="w-[24%]" /><col /></colgroup>
              <thead className="hidden border-y border-hairline bg-tint text-xs text-ink-secondary md:table-header-group">
                <tr>
                  <th scope="col" className="px-6 py-3">Sección</th><th scope="col" className="px-3 py-3">Turno</th>
                  <th scope="col" className="px-3 py-3">Salón asignado</th><th scope="col" className="px-3 py-3">Vigencia del salón</th>
                  <th scope="col"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              {[...groups].map(([key, entries]) => entries.length > 0 && <tbody key={key} className="block md:table-row-group">
                <tr className="block bg-tint md:table-row"><th scope="rowgroup" colSpan={5} className="block border-t border-hairline px-5 py-2 text-[13px] font-semibold text-ink-secondary sm:px-6 md:table-cell">
                  {itemName(data, 'LEVEL', key)} <span className="ml-2 font-normal text-ink-muted">{sectionCount(entries.length)}</span>
                </th></tr>
                {entries.map(({ section, assignment }) => <tr key={section.id} className={structureRow + ' grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-2.5 md:table-row'}>
                  <td className={cell + ' text-[15px] font-semibold md:px-6'}>
                    {section.name}{!isActive(section) && <span className="block text-xs font-normal text-ink-muted">Inactiva</span>}
                  </td>
                  <td className={cell + ' justify-self-end text-[15px]'}>{itemName(data, 'SHIFT', section.shiftId)}</td>
                  <td className={cell + ' text-[15px] font-medium'}>
                    {assignment ? itemName(data, 'ROOM', assignment.roomId) : canPickMissing && isActive(section) ? <span className={pending}>Sin salón</span> : '—'}
                  </td>
                  <td className={cell + ' text-ink-muted tabular-nums'}>
                    {assignment ? <Fragment>Desde {dateLabel(assignment.validFrom)}{assignment.validTo && <span className="block text-xs">Hasta {dateLabel(assignment.validTo)}</span>}</Fragment> : '—'}
                  </td>
                  <td className="col-span-2 text-right md:pr-4">
                    <button type="button" aria-haspopup="dialog" className={structureLink} disabled={!dataReady || !roomsReady}
                      onClick={() => setPanel({ mode: 'section', section, year })}
                      aria-label={'Ver sección ' + section.name + ' de ' + itemName(data, 'LEVEL', key)}>
                      Ver sección
                    </button>
                  </td>
                </tr>)}
              </tbody>)}
            </table>
          )}
        <p className="border-t border-hairline px-5 py-3 text-sm text-ink-muted sm:px-6" aria-live="polite">
          {visible.length === sections.length ? sectionCount(sections.length) : visible.length + ' de ' + sectionCount(sections.length)}
        </p>
      </section>
    )}
    {panel && data && <StructureOverlay initialPanel={panel} data={data} assignments={assignments} day={day} client={client}
      onClose={() => setPanel(undefined)} onRefresh={refresh} onAccessFailure={onAccessFailure} />}
  </div>;
}
