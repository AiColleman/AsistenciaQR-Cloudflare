import { afterEach, describe, expect, it, vi } from 'vitest';
import { FamilyService } from '../../src/server/families/family_service.js';
import { PhotoImportService } from '../../src/server/students/photo_import_service.js';
import { StudentTransactions } from '../../src/server/students/student_transactions.js';
import { buildZip } from '../../src/server/utils/xlsx_zip.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';

const clock = new ControlledTestClock('2026-12-08T12:00:00Z');
const student = { id: 'student', code: 'SIM-0001', document_type: 'DNI', document_number: '00123456', given_names: 'Alumno', family_names: 'Sintético', version: 1 };
afterEach(() => vi.restoreAllMocks());

describe('DNI-only photo matching', () => {
  it('does not upload a previously completed archive again on a replay', async () => {
    const client = { query: async (sql: string) => {
      if (sql.includes('FROM app.academic_years')) return { rows: [{}], rowCount: 1 };
      if (sql.includes('FROM app.students')) return { rows: [student], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    } };
    vi.spyOn(StudentTransactions.prototype, 'run').mockImplementation(async (_actor, _school, work) => work(client as never));
    const bucket = { put: vi.fn() };
    const pool = { query: async () => ({ rows: [{ archive_key: 'archive.zip', status: 'PREVIEWED', unexpired: true, archive_ready: true }] }) };
    const service = new PhotoImportService(pool as never, clock, {} as never, 'local-test-secret', bucket as never);
    vi.spyOn(service, 'status').mockResolvedValue({} as never);
    const archive = buildZip([{ name: '00123456.jpg', content: Buffer.from('synthetic photo') }]);
    await service.preview('actor', 'school', { academicYearId: 'year', replaceExisting: false, archive }, {} as never);
    expect(bucket.put).not.toHaveBeenCalled();
  });
  it('matches DNI despite a different legacy code, rejects code-only files and preserves UUID', async () => {
    let items: Array<{ student_id: string | null; status: string }> = [];
    const client = { query: async (sql: string, args: unknown[] = []) => {
      if (sql.includes('FROM app.academic_years')) return { rows: [{}], rowCount: 1 };
      if (sql.includes('FROM app.students')) return { rows: [student], rowCount: 1 };
      if (sql.includes('INSERT INTO app.photo_import_items')) items = JSON.parse(String(args[0]));
      return { rows: [], rowCount: 0 };
    } };
    vi.spyOn(StudentTransactions.prototype, 'run').mockImplementation(async (_actor, _school, work) => work(client as never));
    const query = async (sql: string) => sql.startsWith('SELECT archive_key')
      ? { rows: [{ archive_key: 'archive.zip', status: 'PREVIEWED', archive_ready: false, unexpired: true }], rowCount: 1 }
      : { rows: [{ id: 'reservation' }], rowCount: 1 };
    const pool = { query, connect: async () => ({ query, release() {} }) };
    const upload = { uploadId: 'multipart-id', uploadPart: vi.fn().mockResolvedValue({ partNumber: 1, etag: 'etag' }), complete: vi.fn().mockResolvedValue({}), abort: vi.fn() };
    const service = new PhotoImportService(pool as never, clock, {} as never, 'local-test-secret', { createMultipartUpload: vi.fn().mockResolvedValue(upload) } as never);
    vi.spyOn(service, 'status').mockResolvedValue({} as never);
    const archive = buildZip(['00123456.jpg', 'SIM-0001.jpg'].map(name => ({ name, content: Buffer.from('synthetic photo') })));
    await service.preview('actor', 'school', { academicYearId: 'year', replaceExisting: false, archive }, {} as never);
    expect(items).toEqual([expect.objectContaining({ student_id: 'student', status: 'READY' }), expect.objectContaining({ student_id: null, status: 'REJECTED' })]);
  });
});

describe('DNI-only guardian matching', () => {
  function service(students = [student]) {
    const pool = { query: async (sql: string) => {
      if (sql.includes('FROM app.account_roles')) return { rows: [{}], rowCount: 1 };
      if (sql.includes('FROM app.academic_years')) return { rows: [{ id: 'year', name: '2026', roster_day: '2026-12-08' }] };
      if (sql.includes('FROM app.students s')) return { rows: students };
      return { rows: [], rowCount: 0 };
    } };
    return new FamilyService(pool as never, clock, {} as never, 'local-test-secret');
  }
  const file = (dni: string) => ({ fileName: 'guardians.csv', fileBase64: Buffer.from(`dni_estudiante,codigo_estudiante,nombres_apoderado,apellidos_apoderado,celular,parentesco\n${dni},SIM-0001,Familiar,Sintético,900000001,MADRE`).toString('base64') });

  it('uses the exact DNI rather than a separate student code', async () => {
    expect((await service().previewGuardianImport('actor', 'school', file('00123456'))).summary).toMatchObject({ validLinks: 1, rejectedRows: 0 });
    expect((await service().previewGuardianImport('actor', 'school', file(''))).summary).toMatchObject({ validLinks: 0, rejectedRows: 1 });
  });
  it('rejects ambiguous DNI without falling back to a code', async () => {
    const duplicate = { ...student, id: 'another', code: 'SIM-0002' };
    const preview = await service([student, duplicate]).previewGuardianImport('actor', 'school', file('00123456'));
    expect(preview.summary).toMatchObject({ validLinks: 0, rejectedRows: 1 });
  });
});
