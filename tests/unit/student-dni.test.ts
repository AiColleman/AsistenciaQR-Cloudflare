import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudentInputSchema, StudentUpdateInputSchema } from '../../src/server/contracts/dtos/student.js';
import { StudentService } from '../../src/server/students/student_service.js';
import { StudentTransactions } from '../../src/server/students/student_transactions.js';
import { ImportService } from '../../src/server/students/import_service.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';

describe('DNI-only student identity', () => {
  afterEach(() => vi.restoreAllMocks());
  const identity = { givenNames: 'Alumno', familyNames: 'Sintético', documentNumber: '00123456' };

  it('accepts a DNI without a separate code and preserves leading zeros', () => {
    expect(StudentInputSchema.parse(identity)).toMatchObject({ code: '00123456', documentType: 'DNI', documentNumber: '00123456' });
  });

  it.each([undefined, null, '', 'SIM-0001', '1234567', '123456789', 12345678])('rejects missing or malformed DNI %s', documentNumber => {
    expect(StudentInputSchema.safeParse({ ...identity, documentNumber }).success).toBe(false);
  });

  it('rejects a conflicting independent code and non-DNI documents', () => {
    expect(StudentInputSchema.safeParse({ ...identity, code: 'SIM-0001' }).success).toBe(false);
    expect(StudentInputSchema.safeParse({ ...identity, documentType: 'CE' }).success).toBe(false);
    expect(StudentUpdateInputSchema.safeParse({ documentNumber: null, expectedVersion: 1, reason: 'Corrección solicitada' }).success).toBe(false);
  });

  it('rejects an explicit CE in the previous STUDENTS import instead of relabeling it as DNI', async () => {
    const query = async (sql: string) => {
      if (sql.includes('FROM app.account_roles')) return { rows: [{}] };
      if (sql.includes('INSERT INTO app.import_jobs')) return { rows: [{ id: 'job', school_id: 'school', kind: 'STUDENTS', status: 'PREVIEWED', created_at: new Date() }] };
      return { rows: [] };
    };
    const pool = { query, connect: async () => ({ query, release() {} }) };
    const service = new ImportService(pool as never, new ControlledTestClock('2026-12-08T12:00:00Z'), {} as never);
    const result = await service.previewImport('actor', 'school', { kind: 'STUDENTS', fileName: 'students.csv', content: 'document_number,document_type,given_names,family_names\n00112233,CE,Alumno,Sintético' });
    expect(result.rows[0]).toMatchObject({ action: 'REJECT', validationError: expect.stringContaining('DNI'), rawData: { document_type: 'CE' } });
  });

  it('updates the stored identity together while retaining the student UUID', async () => {
    const statements: Array<{ sql: string; values: unknown[] }> = [];
    const current = { id: 'student', school_id: 'school', code: '00123456', document_type: 'DNI', document_number: '00123456', given_names: 'Alumno', family_names: 'Sintético', status: 'ACTIVE', version: 1 };
    const client = { query: async (sql: string, values: unknown[] = []) => {
      statements.push({ sql, values });
      if (sql.includes('FOR UPDATE')) return { rows: [current], rowCount: 1 };
      if (sql.includes('UPDATE app.students')) return { rows: [{ ...current, code: '00876543', document_number: '00876543', version: 2 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    } };
    vi.spyOn(StudentTransactions.prototype, 'run').mockImplementation(async (_actor, _school, work) => work(client as never));
    const service = new StudentService({} as never, new ControlledTestClock('2026-12-08T12:00:00Z'), {} as never);
    await service.updateStudent('actor', 'school', 'student', { documentNumber: '00876543', expectedVersion: 1, reason: 'Corrección solicitada' });
    const update = statements.find(statement => statement.sql.includes('UPDATE app.students'))!;
    expect(update.sql).toMatch(/code\s*=\s*\$4/);
    expect(update.values.slice(3)).toEqual(['00876543', 'school', 'student']);
  });
});
