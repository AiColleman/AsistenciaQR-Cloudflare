import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import type { AuthService } from '../../src/server/auth/auth_service.js';
import { ImportService, type CommitImportResult } from '../../src/server/students/import_service.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';

function fixture() {
  const school = randomUUID(), year = randomUUID(), section = randomUUID(), jobId = randomUUID();
  const rows = Array.from({ length: 810 }, (_, i) => ({
    id: randomUUID(), row_index: i + 1, row_key: String(90000000 + i), action: 'CREATE',
    raw_data: { student_code: String(90000000 + i), given_names: 'Alumno', family_names: 'Sintético', document_type: 'DNI', document_number: String(90000000 + i) },
    details: { studentAction: 'CREATE', sectionId: section, effectiveDate: '2026-03-01', dateBasis: 'YEAR_START', yearStartAtPreview: '2026-03-01' },
  }));
  const commands: string[] = [];
  let stored: CommitImportResult | undefined;
  let conflict = false;
  let kind = 'ROSTER', failStatus = false, statuses = 0;
  const query = async (sql: string, values: unknown[] = []) => {
    commands.push(sql);
    if (sql.includes('FROM app.account_roles')) return { rows: [{}] };
    if (sql.includes('SELECT kind FROM app.import_jobs')) return { rows: [{ kind }] };
    if (sql.includes('FROM app.import_jobs')) return { rows: [{ id: jobId, kind, academic_year_id: year, effective_date: '2026-03-01', status: stored ? 'COMMITTED' : 'PREVIEWED', commit_summary: stored }] };
    if (sql.includes('FROM app.import_rows')) return { rows };
    if (sql.includes('FROM app.academic_years')) return { rows: [{ id: year, start_date: '2026-03-01', end_date: '2026-12-31', status: 'OPEN' }] };
    if (sql.includes('SELECT id FROM app.sections')) return { rows: [{ id: section }] };
    if (conflict && sql.includes('FROM app.students')) return { rows: [{ code: rows.at(-1)!.row_key }] };
    if (sql.includes('INSERT INTO app.students') || sql.includes('INSERT INTO app.enrollments')) return { rows: [{ id: randomUUID() }], rowCount: sql.includes('jsonb_to_recordset') ? JSON.parse(String(values[1])).length : 1 };
    if (failStatus && sql.includes('UPDATE app.import_rows') && ++statuses === 25) throw new Error('synthetic status failure');
    if (sql.includes('UPDATE app.import_jobs')) stored = JSON.parse(String(values[2]));
    return { rows: [] };
  };
  const pool = { query, connect: async () => ({ query, release() {} }) } as unknown as Pool;
  const service = new ImportService(pool, new ControlledTestClock('2026-03-01T08:00:00.000Z'), {} as AuthService);
  return { service, school, jobId, rows, commands, conflict: () => { conflict = true; }, legacyFailure: () => { kind = 'STUDENTS'; failStatus = true; } };
}

describe('batched new roster confirmation', () => {
  it.each(['student_code', 'document_number', 'document_type'])('rejects stale preview identity in %s before writing', async field => {
    const f = fixture();
    f.rows.splice(1);
    const row = f.rows[0].raw_data as Record<string, string>;
    row[field] = field === 'document_type' ? 'CE' : 'SIM-OLD';
    await expect(f.service.commitImport('admin', f.school, { jobId: f.jobId })).rejects.toThrow('vuelve a validar');
    expect(f.commands.some(sql => sql.includes('INSERT INTO app.students'))).toBe(false);
    expect(f.commands).toContain('ROLLBACK');
  });

  it('applies 810 new rows with actual progress, bounded queries, and identical replay', async () => {
    const f = fixture();
    const progress: Array<{ phase: string; processed: number; total: number }> = [];
    const result = await f.service.commitImport('admin', f.school, { jobId: f.jobId }, undefined, async value => { progress.push(value); });
    expect(result.createdCount).toBe(810);
    expect(result.rows).toHaveLength(810);
    expect(result.rows.every(row => row.studentId && row.enrollmentId && row.status === 'COMMITTED')).toBe(true);
    expect(f.commands.length).toBeLessThan(80);
    expect(progress.find(value => value.phase === 'applying' && value.processed > 0)).toBeDefined();
    expect(progress.at(-1)).toMatchObject({ phase: 'committing', processed: 810, total: 810 });
    expect(f.commands.at(-1)).toBe('COMMIT');
    f.rows[0].raw_data.student_code = 'SIM-OLD'; // A stored response is still replayed without applying rows again.
    const replay = await f.service.commitImport('admin', f.school, { jobId: f.jobId });
    expect(replay).toEqual(result);
    await expect(f.service.commitImport('admin', f.school, { jobId: f.jobId, selectedRowKeys: [f.rows[0].row_key] })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('rolls back the transaction when a student appeared after preview', async () => {
    const f = fixture();
    f.conflict();
    await expect(f.service.commitImport('admin', f.school, { jobId: f.jobId })).rejects.toThrow('concurrentemente');
    expect(f.commands).toContain('ROLLBACK');
    expect(f.commands).not.toContain('COMMIT');
  });

  it('preserves rejected and unselected rows in a partial confirmation', async () => {
    const f = fixture();
    f.rows[0].action = 'REJECT';
    const selectedRowKeys = f.rows.slice(2, 202).map(row => row.row_key);
    const result = await f.service.commitImport('admin', f.school, { jobId: f.jobId, selectedRowKeys });
    expect(result).toMatchObject({ createdCount: 200, rejectedCount: 1, skippedCount: 609, totalProcessed: 810 });
    expect(result.rows[0].status).toBe('REJECTED');
    expect(result.rows[1].status).toBe('SKIPPED');
    expect(result.rows[2].status).toBe('COMMITTED');
  });

  it('rolls back already applied batches when progress delivery fails', async () => {
    const f = fixture();
    await expect(f.service.commitImport('admin', f.school, { jobId: f.jobId }, undefined, async progress => {
      if (progress.phase === 'applying' && progress.processed >= 200) throw new Error('synthetic disconnect');
    })).rejects.toThrow('synthetic disconnect');
    expect(f.commands.filter(sql => sql.includes('INSERT INTO app.students'))).toHaveLength(2);
    expect(f.commands).toContain('ROLLBACK');
    expect(f.commands).not.toContain('COMMIT');
  });

  it('does not advance fallback progress when the row-status write fails', async () => {
    const f = fixture();
    f.legacyFailure();
    const progress: unknown[] = [];
    await expect(f.service.commitImport('admin', f.school, { jobId: f.jobId }, undefined, async event => {
      if (event.phase === 'applying') progress.push(event);
    })).rejects.toThrow('synthetic status failure');
    expect(progress).toEqual([]);
    expect(f.commands).toContain('ROLLBACK');
  });
});
