import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { PhotoImportService } from '../../src/server/students/photo_import_service.js';
import { createPhotoImportHandlers } from '../../src/server/students/photo_import_http.js';
import { processPhotoImportItem } from '../../src/server/students/photo_import_worker.js';
import { buildZip } from '../../src/server/utils/xlsx_zip.js';

const connection = process.env.PHOTO_IMPORT_TEST_URL;
const valid = connection && new URL(connection);
if (!valid || valid.hostname !== '127.0.0.1' || valid.pathname !== '/photo_import_test') throw new Error('Use an isolated loopback photo_import_test database.');
const pool = new Pool({connectionString:connection});
const setupUrl = new URL(connection!); setupUrl.username = 'test_owner';
const setup = new Pool({connectionString:setupUrl.toString()});
const secret = 'synthetic-photo-import-secret-long-enough', clock = new ControlledTestClock(new Date().toISOString());
const auth = new AuthService(pool,clock,secret);
const school=randomUUID(),actor=randomUUID(),year=randomUUID(),otherYear=randomUUID();
const a=randomUUID(),b=randomUUID(),outside=randomUUID();
const objects=new Map<string,Buffer>();
const multipartParts=new Map<string,Buffer>();
function multipart(key:string,uploadId:string) {
  return { key, uploadId,
    uploadPart:vi.fn(async(partNumber:number,bytes:ArrayBuffer|ArrayBufferView)=>{multipartParts.set(uploadId,Buffer.from(bytes as Uint8Array));return {partNumber,etag:'synthetic'};}),
    complete:vi.fn(async()=>{const bytes=multipartParts.get(uploadId);if(!bytes)throw new Error('No such upload (10024)');objects.set(key,bytes);multipartParts.delete(uploadId);return {};}),
    abort:vi.fn(async()=>{multipartParts.delete(uploadId);}) };
}
const bucket={
  createMultipartUpload:vi.fn(async(key:string)=>multipart(key,randomUUID())),
  resumeMultipartUpload:vi.fn((key:string,uploadId:string)=>multipart(key,uploadId)),
  put:vi.fn(async(key:string,bytes:ArrayBuffer|ArrayBufferView|string|null)=>{objects.set(key,Buffer.from(bytes as Uint8Array));}),
  get:vi.fn(async(key:string,options?:{range?:{offset:number;length:number}})=>{let data=objects.get(key);if(!data)return null;if(options?.range)data=data.subarray(options.range.offset,options.range.offset+options.range.length);return {arrayBuffer:async()=>Uint8Array.from(data!).buffer,text:async()=>data!.toString()};}),
  delete:vi.fn(async(keys:string|string[])=>{for(const k of [keys].flat())objects.delete(k);}),
};
const service=new PhotoImportService(pool,clock,auth,secret,bucket);
const token=()=>auth.createSessionToken({accountId:actor,epoch:1,expiresAt:Date.now()+3600000,mfaVerified:true});
const handlers=createPhotoImportHandlers({identify:async()=>({accountId:actor,mfaVerified:true} as never),authorize:async()=>{},service:()=>service,dispatch:async()=>{}});
const headers=()=>({cookie:'school_session='+token(),origin:'http://school.test','Idempotency-Key':randomUUID()});
async function preview(names:string[],replace=false) {
  const form=new FormData();form.append('archive',new File([new Uint8Array(buildZip(names.map(name=>({name,content:Buffer.from('synthetic')}))))],'photos.zip'));
  const response=await handlers.preview(new Request(`http://school.test/api/v1/photo-imports?schoolId=${school}&academicYearId=${year}&replaceExisting=${replace}`,{method:'POST',headers:headers(),body:form}));
  expect(response.status).toBe(201);return response.json();
}
async function action(job:{id:string;previewToken:string;counts:Record<string,number>},kind='confirm') {
  return handlers.job(new Request(`http://school.test/api/v1/photo-imports/${job.id}?schoolId=${school}`,{method:'POST',headers:{...headers(),'content-type':'application/json'},body:JSON.stringify(kind==='confirm'?{action:'confirm',previewToken:job.previewToken,confirmedCount:job.counts.READY}:{action:'retry'})}));
}
const sanitized=async()=>({sanitizedBuffer:Buffer.from('safe-image'),thumbnailBuffer:Buffer.from('safe-thumb'),mimeType:'image/png' as const,byteSize:10});
describe('bulk photo import with PostgreSQL and public HTTP boundary',()=>{
  beforeAll(async()=>{
    const level=randomUUID(),grade=randomUUID(),shift=randomUUID(),section=randomUUID(),oldSection=randomUUID();
    await setup.query(`INSERT INTO app.schools(id,name) VALUES($1,'Synthetic')`,[school]);
    await setup.query(`INSERT INTO app.accounts(id,auth_subject,email,given_names,family_names) VALUES($1,$2,$2,'Synthetic','Admin')`,[actor,actor+'@example.invalid']);
    await setup.query(`INSERT INTO app.account_roles(account_id,school_id,role,valid_from) VALUES($1,$2,'ADMIN','2020-01-01')`,[actor,school]);
    await setup.query(`INSERT INTO app.account_mfa(account_id,secret) VALUES($1,'SYNTHETIC')`,[actor]);
    await setup.query(`INSERT INTO app.levels(id,school_id,code,name) VALUES($1,$2,'PRIMARY','Synthetic')`,[level,school]);
    await setup.query(`INSERT INTO app.grades(id,school_id,level_id,code,name) VALUES($1,$2,$3,'ONE','Synthetic')`,[grade,school,level]);
    await setup.query(`INSERT INTO app.shifts(id,school_id,level_id,code,name) VALUES($1,$2,$3,'AM','Synthetic')`,[shift,school,level]);
    for(const [y,name] of [[year,'2026'],[otherYear,'2025']]) await setup.query(`INSERT INTO app.academic_years(id,school_id,name,start_date,end_date) VALUES($1,$2,$3,$4,$5)`,[y,school,name,name+'-01-01',name+'-12-31']);
    for(const [s,y]of [[section,year],[oldSection,otherYear]])await setup.query(`INSERT INTO app.sections(id,school_id,academic_year_id,grade_id,shift_id,name) VALUES($1,$2,$3,$4,$5,'A')`,[s,school,y,grade,shift]);
    for(const [id,code,y,s]of [[a,'00123456',year,section],[b,'00234567',year,section],[outside,'00345678',otherYear,oldSection]]){
      await setup.query(`INSERT INTO app.students(id,school_id,code,document_type,document_number,given_names,family_names) VALUES($1,$2,$3,'DNI',$3,'Synthetic','Student')`,[id,school,code]);
      await setup.query(`INSERT INTO app.enrollments(school_id,academic_year_id,student_id,section_id,valid_from) VALUES($1,$2,$3,$4,'2025-01-01')`,[school,y,id,s]);
    }
  });
  afterAll(async()=>{await pool.end();await setup.end();});
  it('matches only the selected year and applies once under concurrent delivery',async()=>{
    const job=await preview(['00123456.jpg','00345678.jpg','unknown.jpg']);
    expect(job.counts).toEqual({READY:1,REJECTED:2});expect(job.missingCount).toBe(1);
    expect((await action(job)).status).toBe(202);
    const item=job.items.find((i:{status:string})=>i.status==='READY');
    const outcomes=await Promise.all([processPhotoImportItem(pool,bucket,item.id,secret,sanitized),processPhotoImportItem(pool,bucket,item.id,secret,sanitized)]);
    expect(outcomes.sort()).toEqual(['DONE','SKIPPED']);
    const photos = (await pool.query(`SELECT r2_image_key,r2_thumbnail_key FROM app.student_photos WHERE student_id=$1 AND status='ACTIVE'`,[a])).rows;
    expect(photos).toHaveLength(1);
    expect(photos[0].r2_image_key).toMatch(new RegExp(`^photos/00123456-${school}/${a}/`));
    expect(photos[0].r2_thumbnail_key).toMatch(new RegExp(`^photos/00123456-${school}/${a}/`));
    expect(await processPhotoImportItem(pool,bucket,item.id,secret,sanitized)).toBe('SKIPPED');
  });
  it('preserves an existing photo by default and rejects a stale replacement preview',async()=>{
    const keep=await preview(['00123456.jpg']);expect(keep.counts.SKIPPED).toBe(1);
    const replace=await preview(['00123456.jpg'],true);
    await setup.query(`UPDATE app.students SET version=version+1 WHERE id=$1`,[a]);
    expect((await action(replace)).status).toBe(409);
    expect((await pool.query(`SELECT count(*)::int AS n FROM app.student_photos WHERE student_id=$1`,[a])).rows[0].n).toBe(1);
  });
  it('retries failed storage without duplicating a photo',async()=>{
    const job=await preview(['00234567.jpg']);expect((await action(job)).status).toBe(202);
    bucket.get.mockRejectedValueOnce(new Error('synthetic storage outage'));
    expect(await processPhotoImportItem(pool,bucket,job.items[0].id,secret,sanitized)).toBe('FAILED');
    expect((await action(job,'retry')).status).toBe(202);
    expect(await processPhotoImportItem(pool,bucket,job.items[0].id,secret,sanitized)).toBe('DONE');
    expect((await service.status(actor,school,job.id)).counts.DONE).toBe(1);
  });
  it('revalidates a revoked administrator before applying queued work',async()=>{
    const job=await preview(['00234567.jpg'],true);expect((await action(job)).status).toBe(202);
    await setup.query(`UPDATE app.account_roles SET valid_to='2021-01-01' WHERE account_id=$1`,[actor]);
    expect(await processPhotoImportItem(pool,bucket,job.items[0].id,secret,sanitized)).toBe('FAILED');
    expect((await setup.query(`SELECT count(*)::int AS n FROM app.student_photos WHERE student_id=$1`,[b])).rows[0].n).toBe(1);
  });
  it('settles an interrupted final attempt instead of leaving it processing forever',async()=>{
    await setup.query(`UPDATE app.account_roles SET valid_to=NULL WHERE account_id=$1`,[actor]);
    const job=await preview(['00234567.jpg'],true);expect((await action(job)).status).toBe(202);
    const item=job.items[0];
    await setup.query(`UPDATE app.photo_import_items SET status='PROCESSING',attempts=5,lease_owner=$2,lease_until=clock_timestamp()-interval '1 minute' WHERE id=$1`,[item.id,randomUUID()]);
    expect(await processPhotoImportItem(pool,bucket,item.id,secret,sanitized)).toBe('SKIPPED');
    expect((await setup.query('SELECT status,retryable,lease_owner,lease_until FROM app.photo_import_items WHERE id=$1',[item.id])).rows[0]).toEqual({status:'FAILED',retryable:false,lease_owner:null,lease_until:null});
  });
});
