import { describe, expect, it, vi } from 'vitest';
import { createPhotoImportHandlers } from '../../src/server/students/photo_import_http.js';
import { ForbiddenError } from '../../src/server/contracts/errors.js';
const school='00000000-0000-4000-8000-000000000001',job='00000000-0000-4000-8000-000000000002';
describe('bulk photo HTTP access boundary',()=>{
  it('rejects unverified sessions and revoked roles without reading uploads',async()=>{
    const service=vi.fn(),identify=vi.fn().mockResolvedValue({accountId:job,mfaVerified:false}),authorize=vi.fn();
    const h=createPhotoImportHandlers({identify,authorize,service,dispatch:async()=>{}});
    const req=()=>new Request(`http://school.test/api/v1/photo-imports?schoolId=${school}&academicYearId=${job}`,{method:'POST',headers:{origin:'http://school.test','content-type':'multipart/form-data; boundary=x',cookie:'school_session=opaque'}});
    expect((await h.preview(req())).status).toBe(403);
    identify.mockResolvedValue({accountId:job,mfaVerified:true});authorize.mockRejectedValue(new ForbiddenError());
    expect((await h.preview(req())).status).toBe(403);expect(service).not.toHaveBeenCalled();
  });
  it('rejects cross-origin confirmations and strict-schema violations, and keeps status private',async()=>{
    const act=vi.fn(),status=vi.fn().mockResolvedValue({id:job}),dispatch=vi.fn();
    const h=createPhotoImportHandlers({identify:async()=>({accountId:job,mfaVerified:true} as never),authorize:async()=>{},service:()=>({act,status,preview:vi.fn()}),dispatch});
    const url=`http://school.test/api/v1/photo-imports/${job}?schoolId=${school}`;
    expect((await h.job(new Request(url,{method:'POST',headers:{origin:'http://other.test','content-type':'application/json'},body:'{}'}))).status).toBe(403);
    const response=await h.job(new Request(url,{headers:{cookie:'school_session=opaque'}}));
    expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect((await h.job(new Request(url,{method:'POST',headers:{origin:'http://school.test','content-type':'application/json',cookie:'school_session=opaque','Idempotency-Key':job},body:JSON.stringify({action:'confirm',previewToken:'a'.repeat(64),confirmedCount:1,extra:true})}))).status).toBe(422);
    expect(act).not.toHaveBeenCalled();expect(dispatch).not.toHaveBeenCalled();
  });
});
