import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStudentHandlers } from '../../src/server/students/student_http.js';
import { ForbiddenError } from '../../src/server/contracts/errors.js';

const schoolId = '00000000-0000-4000-8000-000000000001';
const id = '00000000-0000-4000-8000-000000000002';
const key = '00000000-0000-4000-8000-000000000003';
const student = { id, code: 'ST-001', givenNames: 'Synthetic', familyNames: 'Fixture', status: 'ACTIVE', version: 1, documentType: 'DNI', documentNumber: null };
describe('ST-05 authenticated student boundary', () => {
  let service: any, identify: any, authorize: any, handlers: ReturnType<typeof createStudentHandlers>;
  const request = (path = '', method = 'GET', body?: unknown, headers = {}) => new Request(`http://school.test/api/v1/students${path}?schoolId=${schoolId}`, {
    method, headers: { cookie: 'school_session=opaque-session', origin: 'http://school.test', 'content-type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  beforeEach(() => {
    service = { listStudents: vi.fn().mockResolvedValue({ items: [student], nextCursor: null }), createStudent: vi.fn().mockResolvedValue(student),
      updateStudent: vi.fn().mockResolvedValue(student), deactivateStudent: vi.fn().mockResolvedValue(student), uploadPhoto: vi.fn(), getPhotoMetadata: vi.fn().mockResolvedValue({ id }), getPrivatePhoto: vi.fn() };
    identify = vi.fn().mockResolvedValue({ accountId: id, roles: ['ADMIN'], mfaRequired: true, mfaVerified: true });
    authorize = vi.fn().mockResolvedValue(undefined);
    handlers = createStudentHandlers({ identify, authorize, service: () => service });
  });
  it('requires the authenticated session and ADMIN boundary on every read', async () => {
    expect((await handlers.students(new Request(`http://school.test/api/v1/students?schoolId=${schoolId}`))).status).toBe(401);
    authorize.mockRejectedValue(new ForbiddenError());
    expect((await handlers.students(request())).status).toBe(403);
    expect(service.listStudents).not.toHaveBeenCalled();
  });
  it('returns canonical active records and forwards independent filters', async () => {
    const req = new Request(request().url + '&q=Syn&dni=12345678&shift=morning&status=ACTIVE', { headers: request().headers });
    const response = await handlers.students(req);
    expect(response.status).toBe(200);
    expect((await response.json()).items[0]).toMatchObject({ active: true, documentType: 'DNI', photoAvailable: false });
    expect(service.listStudents.mock.calls[0][2]).toMatchObject({ search: 'Syn', dni: '12345678', shift: 'morning', status: 'ACTIVE' });
    expect(response.headers.get('cache-control')).toContain('no-store');
  });
  it('rejects cross-origin writes and missing keys; binds a valid key to session and body', async () => {
    expect((await handlers.students(request('', 'POST', student, { origin: 'http://other.test', 'Idempotency-Key': key }))).status).toBe(403);
    expect((await handlers.students(request('', 'POST', student))).status).toBe(422);
    const body = { code: 'ST-001', givenNames: 'Synthetic', familyNames: 'Fixture' };
    expect((await handlers.students(request('', 'POST', body, { 'Idempotency-Key': key }))).status).toBe(201);
    expect(service.createStudent.mock.calls[0][4]).toMatchObject({ sessionToken: 'opaque-session', idempotencyKey: key, requestHash: expect.stringMatching(/^[a-f0-9]{64}$/) });
  });
  it('validates object IDs and duplicate query fields without touching data', async () => {
    expect((await handlers.student(request('/invalid'))).status).toBe(422);
    const req = new Request(request().url + '&schoolId=' + schoolId, { headers: request().headers });
    expect((await handlers.students(req)).status).toBe(422);
  });
  it('returns a token-free authorized PhotoView and closes the binary response to caching', async () => {
    const response = await handlers.photo(request(`/${id}/photo`));
    expect(response.status).toBe(200);
    const view = await response.json();
    expect(view.photoId).toBe(id);
    expect(view.url).toContain(`/api/v1/students/${id}/photo/content?schoolId=`);
    expect(view.url).not.toContain('token');
    service.getPrivatePhoto.mockResolvedValue({ buffer: Buffer.from('pixels'), mimeType: 'image/jpeg' });
    const content = await handlers.content(new Request(view.url, { headers: request().headers }));
    expect(content.headers.get('x-content-type-options')).toBe('nosniff');
    expect(content.headers.get('cache-control')).toContain('no-store');
  });
});
