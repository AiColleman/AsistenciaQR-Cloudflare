import { describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { ImportService } from '../../src/server/students/import_service.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import type { AuthService } from '../../src/server/auth/auth_service.js';

describe('roster import preview connection usage', () => {
  it('previews 250 synthetic students with a bounded number of standalone connections', async () => {
    let standaloneQueries = 0;
    let connections = 0;
    let released = 0;
    let savedRows = 0;
    let failInsert = false;
    const identities: Array<Record<string, unknown>> = [];
    const commands: string[] = [];
    const query = async (sql: string, values?: unknown[]) => {
      commands.push(sql);
      if (sql.includes('FROM app.account_roles')) return { rows: [{}] };
      if (sql.includes('FROM app.academic_years')) return { rows: [{ id: 'year', name: '2026', status: 'OPEN', start_date: '2026-03-01', end_date: '2026-12-31' }] };
      if (sql.includes('FROM app.levels')) return { rows: [{ level_id: 'level', level_code: 'PRIMARIA', level_name: 'Primaria' }] };
      if (sql.includes('FROM app.shifts')) return { rows: [{ shift_id: 'shift', level_id: 'level', shift_code: 'MANANA', shift_name: 'Mañana' }] };
      if (sql.includes('FROM app.grades')) return { rows: [{ grade_id: 'grade', level_id: 'level', grade_code: '1G', grade_name: '1.° Grado', active: true }] };
      if (sql.includes('FROM app.sections sec')) return { rows: [{ section_id: 'section', section_code: 'A', section_name: 'A', grade_id: 'grade', grade_code: '1G', grade_name: '1.° Grado', level_id: 'level', level_code: 'PRIMARIA', level_name: 'Primaria', shift_id: 'shift', shift_code: 'MANANA', shift_name: 'Mañana' }] };
      if (sql.includes('FROM app.students')) return { rows: identities };
      if (sql.includes('FROM app.enrollments e')) return { rows: [{ student_id: 'existing', id: 'enrollment', section_id: 'section', section_name: 'A', valid_from: '2026-03-01', status: 'ACTIVE', version: 1 }] };
      if (sql.includes('INSERT INTO app.import_jobs')) return { rows: [{ id: 'job', school_id: 'school', file_name: 'roster.csv', file_fingerprint: 'fingerprint', academic_year_id: 'year', effective_date: '2026-03-01', total_rows: 250, created_rows: 250, matched_rows: 0, diff_rows: 0, updated_rows: 0, rejected_rows: 0, status: 'PREVIEWED', created_at: '2026-03-01' }] };
      if (sql.includes('INSERT INTO app.import_rows')) {
        if (failInsert) throw new Error('synthetic insert failure');
        savedRows += sql.includes('jsonb_to_recordset') ? JSON.parse(String(values?.[1])).length : 1;
      }
      return { rows: [] };
    };
    const pool = {
      query: async (sql: string) => { standaloneQueries++; return query(sql); },
      connect: async () => { connections++; return { query, release: () => { released++; } }; },
    } as unknown as Pool;
    const clock = new ControlledTestClock('2026-03-01T08:00:00.000Z');
    const service = new ImportService(pool, clock, {} as AuthService);
    const rows = Array.from({ length: 250 }, (_, index) => `Alumno,Ejemplo,Primaria,1,A,DNI,${index === 0 ? '00000001' : 90000000 + index}`);
    const content = ['given_names,family_names,level,grade,section,document_type,document_number', ...rows].join('\n');

    const progress: Array<{ phase: string; processed: number; total: number }> = [];
    const preview = await service.previewImport('admin', 'school', { kind: 'ROSTER', fileName: 'roster.csv', content, academicYearId: 'year' }, undefined, async value => { progress.push(value); });

    expect(preview.totalRows).toBe(250);
    expect(preview.createdRows).toBe(250);
    expect(preview.rejectedRows).toBe(0);
    expect(preview.rows.every(row => row.action === 'CREATE')).toBe(true);
    expect(preview.rows[0]).toMatchObject({ rowKey: '00000001', rawData: { student_code: '00000001', document_number: '00000001' } });
    expect(savedRows).toBe(250);
    expect(standaloneQueries).toBeLessThanOrEqual(1);
    expect(connections).toBe(1);
    expect(released).toBe(1);
    expect(commands.length).toBeLessThan(16);
    expect(progress.filter(value => value.phase === 'validating').at(-1)).toMatchObject({ processed: 250, total: 250 });
    expect(progress.some(value => value.phase === 'saving')).toBe(true);
    const validated = progress.filter(value => value.phase === 'validating').map(value => value.processed);
    expect(validated).toEqual([...validated].sort((a, b) => a - b));

    identities.push(
      { id: 'existing', code: '00000001', given_names: 'Alumno', family_names: 'Ejemplo', document_type: 'DNI', document_number: '00000001', status: 'ACTIVE', version: 1 },
      { id: 'another', code: 'OTHER-CODE', document_type: 'dni', document_number: '90000001', status: 'ACTIVE', version: 1 },
      { id: 'inactive', code: '90000002', document_type: 'DNI', document_number: '90000002', status: 'INACTIVE', version: 1 },
    );
    const repeated = await service.previewImport('admin', 'school', { kind: 'ROSTER', fileName: 'roster.csv', content, academicYearId: 'year' });
    expect(repeated.rows[0].action).toBe('MATCH');
    expect(repeated.rows[1]).toMatchObject({ action: 'REJECT', validationError: expect.stringContaining('ya está asignado') });
    expect(repeated.rows[2]).toMatchObject({ action: 'REJECT', validationError: expect.stringContaining('desactivado') });

    commands.length = 0;
    failInsert = true;
    await expect(service.previewImport('admin', 'school', { kind: 'ROSTER', fileName: 'roster.csv', content, academicYearId: 'year' })).rejects.toThrow('synthetic insert failure');
    expect(commands).toContain('ROLLBACK');
    expect(commands).not.toContain('COMMIT');
    expect(released).toBe(3);
  });

  it('releases the preview connection when validation fails before the transaction', async () => {
    let released = false;
    const pool = {
      query: async () => ({ rows: [{}] }),
      connect: async () => ({ query: async () => ({ rows: [] }), release: () => { released = true; } }),
    } as unknown as Pool;
    const service = new ImportService(pool, new ControlledTestClock('2026-03-01T08:00:00.000Z'), {} as AuthService);
    const content = 'student_code,given_names,family_names,level,grade,section\n90000001,Alumno,Ejemplo,Primaria,1,A';

    await expect(service.previewImport('admin', 'school', { kind: 'ROSTER', fileName: 'roster.csv', content, academicYearId: 'missing' })).rejects.toThrow('Año lectivo no encontrado');
    expect(released).toBe(true);
  });
});
