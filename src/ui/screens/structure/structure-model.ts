import type { ZodType } from 'zod';
import {
  RoomAssignmentPageSchema, SchoolConfigSchema, StructureItemPageSchema, StructureItemSchema, YearPageSchema, YearSchema,
  type RoomAssignment, type SchoolConfig, type StructureItem, type StructureKindEnum, type Year, type YearStatusEnum,
} from '@/server/contracts/dtos/structure';

export type AccessFailure = 'expired' | 'forbidden';
export type CatalogKind = Exclude<StructureKindEnum, 'SECTION'>;
export type CatalogPage = 'years' | CatalogKind | 'institution';

export interface StructureData {
  config: SchoolConfig;
  years: Year[];
  catalogs: Record<StructureKindEnum, StructureItem[]>;
}

export interface StructureChange {
  method: 'POST' | 'PATCH';
  path: string;
  body: Record<string, unknown>;
  query?: { kind: StructureKindEnum };
}

export interface StructureOperation {
  run(): Promise<unknown>;
}

export interface StructureClient {
  load(signal: AbortSignal): Promise<StructureData>;
  assignments(yearId: string, signal: AbortSignal): Promise<RoomAssignment[]>;
  operation(method: StructureChange['method'], path: string, body: StructureChange['body'], query?: StructureChange['query']): StructureOperation;
}

export const catalogPages: Record<CatalogPage, { title: string; item: string; description: string }> = {
  years: { title: 'Años escolares', item: 'año escolar', description: 'Define los períodos a los que pertenecen las secciones.' },
  LEVEL: { title: 'Niveles', item: 'nivel', description: 'Organiza los grados por nivel educativo.' },
  GRADE: { title: 'Grados', item: 'grado', description: 'Define los grados que puedes usar al crear una sección.' },
  SHIFT: { title: 'Turnos', item: 'turno', description: 'Define los turnos de cada nivel. Configura sus horas en Horarios y calendario.' },
  ROOM: { title: 'Salones', item: 'salón', description: 'Registra los espacios físicos que puedes asignar a las secciones.' },
  GATE_POINT: { title: 'Puntos de ingreso', item: 'punto de ingreso', description: 'Registra las entradas que aparecen en el control de Puerta.' },
  institution: { title: 'Institución', item: 'institución', description: 'Administra el nombre del colegio y el contacto de soporte.' },
};

export const yearStatuses: Record<YearStatusEnum, string> = {
  OPEN: 'Abierto', ACTIVE: 'En curso', DRAFT: 'Borrador', INACTIVE: 'Inactivo', CLOSED: 'Cerrado',
};

type Failure = { state?: string; code?: string; ambiguous?: boolean };

function failure(state: string, extra?: Omit<Failure, 'state'>) {
  return Object.assign(new Error(state), { state, ...extra });
}

function parseResponse<T>(schema: ZodType<T>, payload: unknown, ambiguous = false): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw failure('unavailable', { ambiguous });
  return parsed.data;
}

function structureItemMatches(item: StructureItem, kind: StructureKindEnum) {
  return item.kind === kind && (kind !== 'SECTION' || Boolean(item.academicYearId && item.shiftId));
}

export function createStructureClient(schoolId: string): StructureClient {
  async function request(path: string, query: Record<string, string>, options: RequestInit = {}, writing = false) {
    const params = new URLSearchParams({ schoolId, ...query });
    let response: Response;
    try {
      response = await fetch('/api/v1' + path + '?' + params, {
        credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, ...options,
      });
    } catch {
      throw failure('offline', { ambiguous: writing });
    }
    if (response.status === 401 || response.status === 403) throw failure(response.status === 401 ? 'expired' : 'forbidden');
    const uncertain = writing && (response.status >= 500 || response.status === 408);
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw failure('unavailable', { ambiguous: uncertain || writing && response.ok });
    }
    if (!response.ok) {
      const envelope = payload && typeof payload === 'object' && 'error' in payload ? payload.error : undefined;
      const code = envelope && typeof envelope === 'object' && 'code' in envelope && typeof envelope.code === 'string' ? envelope.code : undefined;
      const state = response.status === 409 ? 'conflict' : [400, 422].includes(response.status) ? 'invalid' : 'unavailable';
      throw failure(state, { code, ambiguous: uncertain });
    }
    return payload;
  }

  async function pages<T>(path: string, schema: ZodType<{ items: T[]; nextCursor: string | null }>, query: Record<string, string>, signal: AbortSignal) {
    const items: T[] = [];
    const seen = new Set<string>();
    let cursor: string | null = null;
    do {
      const payload = await request(path, { ...query, limit: '100', ...(cursor ? { cursor } : {}) }, { signal });
      const page = parseResponse(schema, payload);
      items.push(...page.items);
      cursor = page.nextCursor;
      if (cursor) {
        if (seen.has(cursor)) throw failure('unavailable');
        seen.add(cursor);
      }
    } while (cursor);
    return items;
  }

  async function catalog(kind: StructureKindEnum, signal: AbortSignal) {
    const items = await pages('/structure', StructureItemPageSchema, { kind }, signal);
    if (!items.every((item) => structureItemMatches(item, kind))) throw failure('unavailable');
    return items;
  }

  return {
    async load(signal) {
      const [config, years, LEVEL, GRADE, SHIFT, SECTION, ROOM, GATE_POINT] = await Promise.all([
        request('/school/config', {}, { signal }).then((payload) => parseResponse(SchoolConfigSchema, payload)),
        pages('/academic-years', YearPageSchema, {}, signal),
        catalog('LEVEL', signal), catalog('GRADE', signal), catalog('SHIFT', signal),
        catalog('SECTION', signal), catalog('ROOM', signal), catalog('GATE_POINT', signal),
      ]);
      return { config, years, catalogs: { LEVEL, GRADE, SHIFT, SECTION, ROOM, GATE_POINT } };
    },
    assignments: (academicYearId, signal) => pages('/room-assignments', RoomAssignmentPageSchema, { academicYearId }, signal),
    operation(method, path, body, query) {
      const encoded = JSON.stringify(body);
      const key = crypto.randomUUID();
      return {
        async run() {
          const payload = await request(path, query ?? {}, {
            method, body: encoded, headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'Idempotency-Key': key },
          }, true);
          if (path.startsWith('/room-assignments')) {
            if (!payload || typeof payload !== 'object' || !('status' in payload) || payload.status !== 'OK') {
              throw failure('unavailable', { ambiguous: true });
            }
            return payload;
          }
          if (path.startsWith('/academic-years')) return parseResponse(YearSchema, payload, true);
          if (path === '/school/config') return parseResponse(SchoolConfigSchema, payload, true);
          const item = parseResponse(StructureItemSchema, payload, true);
          if (!structureItemMatches(item, item.kind)) throw failure('unavailable', { ambiguous: true });
          return item;
        },
      };
    },
  };
}

export function currentAssignment(assignments: RoomAssignment[], sectionId: string, day: string) {
  return assignments.filter((item) => item.sectionId === sectionId && !item.endedAt && item.validFrom <= day && (!item.validTo || item.validTo >= day))
    .sort((left, right) => right.validFrom.localeCompare(left.validFrom))[0];
}

export function identifyFailure(error: unknown): Failure {
  return error && typeof error === 'object' ? error as Failure : {};
}

export function accessFailure(error: unknown): AccessFailure | undefined {
  const { state } = identifyFailure(error);
  return state === 'expired' || state === 'forbidden' ? state : undefined;
}

export function structureMessage(error: unknown) {
  const { code, state, ambiguous } = identifyFailure(error);
  if (ambiguous) return 'No se pudo confirmar el resultado. Reintenta la misma operación para recuperarlo sin duplicar el cambio.';
  const businessErrors: Record<string, string> = {
    STRUCTURE_DUPLICATE: 'Ya existe un registro con esos datos. Revisa el nombre, el código y el grupo del año.',
    ROOM_OCCUPIED: 'El salón está ocupado en ese turno y esas fechas. Elige otro salón o ajusta la vigencia.',
    YEAR_CLOSED: 'El año escolar está cerrado y su historial está disponible para consulta.',
    VERSION_CONFLICT: 'Otra persona modificó el registro. Actualiza los datos y revisa la versión vigente.',
    IDEMPOTENCY_CONFLICT: 'Actualiza los datos antes de iniciar una nueva operación.',
    DATA_IN_USE: 'El registro está en uso. Revisa sus relaciones vigentes.',
    VALIDATION_ERROR: 'Revisa los datos del formulario y sus relaciones.',
    INVALID_REQUEST: 'Revisa los datos del formulario.',
  };
  return businessErrors[code ?? ''] ?? (state === 'offline'
    ? 'La conexión se interrumpió. Comprueba tu conexión y vuelve a intentar.'
    : 'No se pudo completar la operación. Vuelve a intentar.');
}

export function itemName(data: StructureData, kind: StructureKindEnum, id: string | null | undefined) {
  return data.catalogs[kind].find((item) => item.id === id)?.name ?? 'No disponible';
}

export function selectStructureYear(years: Year[], yearId: string, day: string) {
  return years.find((year) => year.id === yearId)
    ?? years.find((year) => (year.status === 'OPEN' || year.status === 'ACTIVE') && year.startDate <= day && day <= year.endDate)
    ?? years.find((year) => year.status === 'OPEN' || year.status === 'ACTIVE')
    ?? years[0];
}

const dateFormatter = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const dateLabel = (value: string) => dateFormatter.format(new Date(value + 'T00:00:00Z'));
export const readDay = (year: Year, day: string) => year.status === 'CLOSED' ? year.endDate : day;
export const isActive = (item: StructureItem) => item.active !== false;
export const searchKey = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-PE').trim();
export const sectionCount = (count: number) => count + (count === 1 ? ' sección' : ' secciones');

export const structureAction = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none lg:min-h-10';
export const structurePrimary = structureAction + ' bg-wine text-white enabled:hover:bg-wine-hover';
export const structureSecondary = structureAction + ' border border-hairline bg-surface text-ink enabled:hover:bg-tint';
export const structureLink = structureAction + ' text-wine enabled:hover:bg-wine/8';
export const structureField = 'min-h-11 w-full min-w-0 rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-wine focus:ring-2 focus:ring-wine/20 disabled:opacity-55 lg:min-h-10';
export const structureRow = 'border-t border-hairline transition-colors hover:bg-wine/[0.045] focus-within:bg-wine/[0.06] motion-reduce:transition-none';
