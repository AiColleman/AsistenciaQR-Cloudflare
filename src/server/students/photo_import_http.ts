import { createHash } from 'node:crypto';
import { z, ZodError } from 'zod';
import { AuthService } from '../auth/auth_service.js';
import { configuredSecret, readJson, requireJsonOrigin, sessionToken } from '../auth/auth_http.js';
import { AppError, DependencyUnavailableError, ForbiddenError, ValidationError } from '../contracts/errors.js';
import type { SessionView } from '../contracts/dtos/auth.js';
import { getCloudflareEnv } from '../db/cloudflare_env.js';
import { getAppPool } from '../db/pool.js';
import { computeCanonicalRequestHash } from '../operations/operation_service.js';
import { SystemClock } from '../utils/clock.js';
import { MAX_PHOTO_ZIP_BYTES } from './photo_import_archive.js';
import { PhotoImportService, dispatchPhotoImport } from './photo_import_service.js';
import type { StudentMutationContext } from './student_transactions.js';

interface Dependencies { identify: (token: string) => Promise<SessionView>; authorize: (actor:string,school:string)=>Promise<void>; service: () => Pick<PhotoImportService,'preview'|'status'|'act'>; dispatch: (id: string) => Promise<void> }
const uuid = z.string().uuid();
const query = z.object({ schoolId: uuid, academicYearId: uuid.optional(), replaceExisting: z.enum(['true','false']).optional() }).strict();
const actionSchema = z.discriminatedUnion('action', [z.object({ action: z.literal('confirm'), previewToken: z.string().regex(/^[a-f0-9]{64}$/), confirmedCount: z.number().int().min(1).max(1000) }).strict(), z.object({ action: z.literal('retry') }).strict()]);
async function multipart(request: Request) {
  const reader = request.body?.getReader(); if (!reader) throw new ValidationError('Selecciona el ZIP.');
  const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const { value, done } = await reader.read(); if (done) break;
    size += value.length; if (size > MAX_PHOTO_ZIP_BYTES + 1024 * 1024 + 65536) { await reader.cancel(); throw new ValidationError('El ZIP debe pesar hasta 20 MB y la relación hasta 1 MB.'); } chunks.push(value);
  } } finally { reader.releaseLock(); }
  let form: FormData;
  try { form = await new Request(request.url, { method: 'POST', headers: request.headers, body: new Uint8Array(Buffer.concat(chunks)) }).formData(); }
  catch { throw new ValidationError('No se pudieron leer los archivos.'); }
  if ([...form.keys()].some(k => !['archive','mapping'].includes(k)) || form.getAll('archive').length !== 1 || form.getAll('mapping').length > 1) throw new ValidationError('Envía un ZIP y, opcionalmente, una relación Excel o CSV.');
  const archive = form.get('archive'), mapping = form.get('mapping');
  if (!(archive instanceof File) || !/\.zip$/i.test(archive.name) || archive.size > MAX_PHOTO_ZIP_BYTES || !archive.size) throw new ValidationError('Selecciona un ZIP de hasta 20 MB.');
  if (mapping !== null && (!(mapping instanceof File) || !/\.(csv|xlsx)$/i.test(mapping.name) || mapping.size > 1024 * 1024)) throw new ValidationError('La relación debe ser Excel o CSV, de hasta 1 MB.');
  return { archive: Buffer.from(await archive.arrayBuffer()), ...(mapping instanceof File ? { mapping: { name: mapping.name, bytes: Buffer.from(await mapping.arrayBuffer()) } } : {}) };
}
export function createPhotoImportHandlers(deps: Dependencies) {
  const handle = (job: boolean) => async (request: Request) => {
    const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' };
    try {
      if (!(job ? ['GET','POST'] : ['POST']).includes(request.method)) return new Response(null, { status: 405, headers: { ...headers, Allow: job ? 'GET, POST' : 'POST' } });
      const url = new URL(request.url);
      if (request.method === 'POST') {
        if (job) requireJsonOrigin(request);
        else if (request.headers.get('origin') !== url.origin || !request.headers.get('content-type')?.startsWith('multipart/form-data;')) throw new ForbiddenError();
      }
      const token = sessionToken(request), session = await deps.identify(token);
      if (session.mfaVerified !== true) throw new ForbiddenError('Completa la verificación adicional de seguridad.');
      const raw: Record<string,string> = {};
      for (const [k,v] of url.searchParams) { if (k in raw) throw new ValidationError('Parámetro duplicado.'); raw[k] = v; }
      const q = query.parse(raw);
      if (job && (q.academicYearId || q.replaceExisting !== undefined) || !job && !q.academicYearId) throw new ValidationError('Revisa el año seleccionado.');
      const id = job ? uuid.parse(url.pathname.split('/').at(-1)) : undefined;
      // Authorize before buffering the archive, using the same active-role check as mutations.
      await deps.authorize(session.accountId, q.schoolId);
      const service = deps.service();
      if (request.method === 'GET') return Response.json(await service.status(session.accountId,q.schoolId,id!), { headers });
      const key = uuid.parse(request.headers.get('Idempotency-Key'));
      const input = job ? actionSchema.parse(await readJson(request)) : await multipart(request);
      const hashInput = job ? input : { archiveHash: createHash('sha256').update((input as Awaited<ReturnType<typeof multipart>>).archive).digest('hex'), mappingHash: 'mapping' in input && input.mapping ? createHash('sha256').update(input.mapping.bytes).digest('hex') : null };
      const context: StudentMutationContext = { sessionToken: token, idempotencyKey: key, requestHash: computeCanonicalRequestHash({ method: 'POST', path: url.pathname, query: q, body: hashInput, actorId: session.accountId, schoolId: q.schoolId }), operationName: job ? 'photo-import.action' : 'photo-import.preview', httpStatus: job ? 202 : 201 };
      if (!job) return Response.json(await service.preview(session.accountId,q.schoolId,{ ...input as Awaited<ReturnType<typeof multipart>>, academicYearId:q.academicYearId!,replaceExisting:q.replaceExisting==='true' },context), { status:201,headers });
      const result = await service.act(session.accountId,q.schoolId,id!,input as z.infer<typeof actionSchema>,context);
      await deps.dispatch(id!).catch(() => {}); // Durable jobs are also redispatched by the scheduled handler.
      return Response.json(result,{status:202,headers});
    } catch (error) {
      const safe = error instanceof AppError ? error : error instanceof ZodError ? new ValidationError('Revisa los datos de la importación.') : new DependencyUnavailableError();
      return Response.json({ error: { code:safe.code,message:safe.message,retryable:safe.retryable } },{status:safe.statusCode,headers});
    }
  };
  return { preview: handle(false), job: handle(true) };
}
async function authorizePhotoImport(actor: string, school: string) {
  if (!(await getAppPool().query(`SELECT r.id FROM app.account_roles r JOIN app.accounts a ON a.id=r.account_id
    WHERE r.account_id=$1 AND r.school_id=$2 AND a.active AND r.role='ADMIN' AND r.valid_from<=$3 AND (r.valid_to IS NULL OR r.valid_to>=$3)`,[actor,school,new SystemClock().todaySchoolDay()])).rowCount) throw new ForbiddenError();
}
export const photoImportHttp = createPhotoImportHandlers({
  authorize: authorizePhotoImport,
  identify: token => new AuthService(getAppPool(),new SystemClock(),configuredSecret()).getMe(token),
  service: () => { const bucket=getCloudflareEnv()?.PHOTOS_BUCKET; if(!bucket) throw new DependencyUnavailableError('El almacenamiento de fotos no está disponible.'); return new PhotoImportService(getAppPool(),new SystemClock(),new AuthService(getAppPool(),new SystemClock(),configuredSecret()),configuredSecret(),bucket); },
  dispatch: id => dispatchPhotoImport(getAppPool(),getCloudflareEnv()?.REPORTS_QUEUE,id),
});
