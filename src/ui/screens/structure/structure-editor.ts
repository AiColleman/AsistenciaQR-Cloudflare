import type { RoomAssignment, SchoolConfig, StructureItem, StructureKindEnum, Year, YearStatusEnum } from '@/server/contracts/dtos/structure';
import { catalogPages, dateLabel, isActive, itemName, yearStatuses, type CatalogKind, type StructureChange, type StructureData } from './structure-model';

export type Editor =
  | { type: 'new-section'; year: Year }
  | { type: 'new-record'; kind: CatalogKind }
  | { type: 'rename' | 'toggle'; item: StructureItem }
  | { type: 'assign'; section: StructureItem; start: string }
  | { type: 'finish'; assignment: RoomAssignment }
  | { type: 'year'; year?: Year }
  | { type: 'institution'; config: SchoolConfig };

export type Draft = Record<string, string>;
type Option = { id: string; name: string };
type Field = {
  key: string;
  title: string;
  required?: boolean;
  maxLength?: number;
  kind?: 'date' | 'reason';
  options?: Option[];
};

interface EditorForm {
  title: string;
  description: string;
  initial: Draft;
  fields(draft: Draft): Field[];
  change(draft: Draft): StructureChange;
}

const field = (key: string, title: string, maxLength: number, required = true): Field => ({ key, title, maxLength, required });
const date = (key: string, title: string, required = true): Field => ({ key, title, kind: 'date', required });
const choice = (key: string, title: string, options: Option[]): Field => ({ key, title, options, required: true });
const reason: Field = { key: 'reason', title: 'Motivo del cambio', kind: 'reason', maxLength: 1000, required: true };
const create = (path: string, body: StructureChange['body']): StructureChange => ({ method: 'POST', path, body });
const patch = (path: string, body: StructureChange['body'], kind?: StructureKindEnum): StructureChange => ({
  method: 'PATCH', path, body, ...(kind ? { query: { kind } } : {}),
});
const versioned = (item: { version: number }, draft: Draft) => ({ expectedVersion: item.version, reason: draft.reason });

export function editorForm(editor: Editor, data: StructureData): EditorForm {
  const active = (kind: StructureKindEnum) => data.catalogs[kind].filter(isActive);
  switch (editor.type) {
    case 'new-section':
      return {
        title: 'Crear sección', description: editor.year.name, initial: {},
        fields: (draft) => [
          choice('levelId', 'Nivel', active('LEVEL')),
          choice('gradeId', 'Grado', active('GRADE').filter((item) => item.parentId === draft.levelId)),
          choice('shiftId', 'Turno', active('SHIFT').filter((item) => item.parentId === draft.levelId)),
          field('name', 'Nombre de la sección', 100),
        ],
        change: (draft) => create('/structure', {
          kind: 'SECTION', name: draft.name, academicYearId: editor.year.id, gradeId: draft.gradeId, shiftId: draft.shiftId,
        }),
      };
    case 'new-record': {
      const kind = editor.kind;
      return {
        title: 'Agregar ' + catalogPages[kind].item, description: catalogPages[kind].description, initial: {},
        fields: () => [
          field('name', 'Nombre', 100), field('code', 'Código (opcional)', 50, false),
          ...(['GRADE', 'SHIFT'].includes(kind) ? [choice('levelId', 'Nivel', active('LEVEL'))] : []),
        ],
        change: (draft) => create('/structure', {
          kind, name: draft.name,
          ...(draft.levelId ? { levelId: draft.levelId } : {}),
          ...(draft.code ? { code: draft.code } : {}),
        }),
      };
    }
    case 'rename':
    case 'toggle': {
      const { item } = editor;
      const rename = editor.type === 'rename';
      const title = rename ? 'Editar nombre' : isActive(item) ? 'Desactivar registro' : 'Reactivar registro';
      return {
        title, description: item.name, initial: { name: item.name },
        fields: () => rename ? [field('name', 'Nombre', 100), reason] : [reason],
        change: (draft) => patch('/structure/' + encodeURIComponent(item.id), {
          ...versioned(item, draft), ...(rename ? { name: draft.name } : { active: !isActive(item) }),
        }, item.kind),
      };
    }
    case 'assign':
      return {
        title: 'Asignar salón',
        description: editor.section.name + ' · ' + itemName(data, 'SHIFT', editor.section.shiftId),
        initial: { validFrom: editor.start },
        fields: () => [choice('roomId', 'Salón', active('ROOM')), date('validFrom', 'Vigente desde'), date('validTo', 'Vigente hasta (opcional)', false)],
        change: (draft) => create('/room-assignments', {
          sectionId: editor.section.id, shiftId: editor.section.shiftId, roomId: draft.roomId,
          validFrom: draft.validFrom, validTo: draft.validTo || null,
        }),
      };
    case 'finish':
      return {
        title: 'Finalizar asignación',
        description: itemName(data, 'SECTION', editor.assignment.sectionId) + ' · ' + itemName(data, 'ROOM', editor.assignment.roomId),
        initial: {},
        fields: () => [reason],
        change: (draft) => create('/room-assignments/' + encodeURIComponent(editor.assignment.id) + '/end', versioned(editor.assignment, draft)),
      };
    case 'year': {
      const { year } = editor;
      const statuses = ['DRAFT', 'OPEN', 'INACTIVE'] as const;
      return {
        title: year ? 'Editar año escolar' : 'Agregar año escolar',
        description: year ? year.name : 'Define el inicio y fin del período escolar.',
        initial: year ? { name: year.name, startDate: year.startDate, endDate: year.endDate, status: year.status === 'ACTIVE' ? 'OPEN' : year.status } : {},
        fields: () => [
          field('name', 'Nombre', 50), date('startDate', 'Inicio'), date('endDate', 'Fin'),
          ...(year ? [choice('status', 'Estado', statuses.map((id) => ({ id, name: yearStatuses[id] }))), reason] : []),
        ],
        change: (draft) => {
          const body = { name: draft.name, startDate: draft.startDate, endDate: draft.endDate };
          return year
            ? patch('/academic-years/' + encodeURIComponent(year.id), { ...body, status: draft.status, ...versioned(year, draft) })
            : create('/academic-years', body);
        },
      };
    }
    case 'institution':
      return {
        title: 'Editar datos de la institución', description: 'El sistema solicita verificación multifactor para esta operación.',
        initial: { name: editor.config.name, supportContact: editor.config.supportContact },
        fields: () => [field('name', 'Nombre del colegio', 150), field('supportContact', 'Contacto de soporte (opcional)', 250, false), reason],
        change: (draft) => patch('/school/config', { name: draft.name, supportContact: draft.supportContact, ...versioned(editor.config, draft) }),
      };
  }
}

export function validateDraft(form: EditorForm, draft: Draft) {
  const missing = form.fields(draft).find((item) => item.required && !draft[item.key]);
  if (missing) return 'Completa el campo «' + missing.title + '».';
  if (draft.reason !== undefined && draft.reason.length < 10) return 'Escribe un motivo de al menos 10 caracteres.';
  if (draft.validTo && draft.validTo < draft.validFrom) return 'La fecha de fin debe ser igual o posterior al inicio.';
  if (draft.endDate && draft.endDate <= draft.startDate) return 'La fecha de fin debe ser posterior al inicio.';
  return '';
}

export function changeSummary(change: StructureChange, data: StructureData): Array<[string, string]> {
  const labels: Record<string, string> = {
    name: 'Nombre', code: 'Código', startDate: 'Inicio', endDate: 'Fin', validFrom: 'Vigente desde',
    validTo: 'Vigente hasta', supportContact: 'Contacto de soporte', reason: 'Motivo', status: 'Estado', active: 'Estado',
    academicYearId: 'Año escolar', levelId: 'Nivel', gradeId: 'Grado', shiftId: 'Turno', sectionId: 'Sección', roomId: 'Salón',
  };
  const kinds = { levelId: 'LEVEL', gradeId: 'GRADE', shiftId: 'SHIFT', sectionId: 'SECTION', roomId: 'ROOM' } as const;
  return Object.entries(change.body).filter(([key]) => key in labels).map(([key, value]) => {
    let display = String(value ?? 'Sin fecha de fin') || 'Sin contacto';
    if (key in kinds && typeof value === 'string') display = itemName(data, kinds[key as keyof typeof kinds], value);
    if (key === 'academicYearId') display = data.years.find((year) => year.id === value)?.name ?? 'No disponible';
    if (key === 'active') display = value ? 'Activo' : 'Inactivo';
    if (key === 'status') display = yearStatuses[value as YearStatusEnum] ?? display;
    if (['startDate', 'endDate', 'validFrom', 'validTo'].includes(key) && typeof value === 'string') display = dateLabel(value);
    return [labels[key], display];
  });
}
