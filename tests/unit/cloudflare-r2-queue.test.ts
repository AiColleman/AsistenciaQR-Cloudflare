import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Pool } from 'pg';

const state = vi.hoisted(() => ({
  reportsMap: new Map<string, { value: Uint8Array; contentType?: string }>(),
  photosMap: new Map<string, { value: Uint8Array; contentType?: string; cacheControl?: string }>(),
}));

vi.mock('../../src/server/db/cloudflare_env.js', () => ({
  getCloudflareEnv: () => ({
    REPORTS_BUCKET: {
      async put(key: string, value: ArrayBuffer | ArrayBufferView | string, opts?: { httpMetadata?: { contentType?: string } }) {
        const buf = typeof value === 'string'
          ? Buffer.from(value, 'utf8')
          : ArrayBuffer.isView(value)
            ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
            : Buffer.from(value);
        state.reportsMap.set(key, { value: new Uint8Array(buf), contentType: opts?.httpMetadata?.contentType });
      },
      async get(key: string) {
        const hit = state.reportsMap.get(key);
        if (!hit) return null;
        return {
          async arrayBuffer() {
            return hit.value.slice().buffer;
          },
          async text() {
            return Buffer.from(hit.value).toString('utf8');
          },
        };
      },
      async delete() {},
    },
    PHOTOS_BUCKET: {
      async put(
        key: string,
        value: ArrayBuffer | ArrayBufferView | string,
        opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
      ) {
        const buf = typeof value === 'string'
          ? Buffer.from(value, 'utf8')
          : ArrayBuffer.isView(value)
            ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
            : Buffer.from(value);
        state.photosMap.set(key, {
          value: new Uint8Array(buf),
          contentType: opts?.httpMetadata?.contentType,
          cacheControl: opts?.httpMetadata?.cacheControl,
        });
      },
      async get(key: string) {
        const hit = state.photosMap.get(key);
        if (!hit) return null;
        return {
          async arrayBuffer() {
            return hit.value.slice().buffer;
          },
          async text() {
            return Buffer.from(hit.value).toString('utf8');
          },
        };
      },
      async delete(keys: string | string[]) {
        for (const k of Array.isArray(keys) ? keys : [keys]) {
          state.photosMap.delete(k);
        }
      },
    },
  }),
  scheduleBackgroundTask: () => {},
}));

import { ExportPendingError, ValidationError } from '../../src/server/contracts/errors.js';
import { ReportService } from '../../src/server/reports/report_service.js';
import { decodeReportBytesToContent, encodeReportBytes, readReportFromR2, storeReportInR2 } from '../../src/server/reports/report_storage.js';
import {
  deleteStudentPhotosFromR2,
  getPhotosBucket,
  loadStoredPhotoBytes,
  studentPhotoKeys,
  storeStudentPhotoInR2,
} from '../../src/server/students/photo_storage.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';

describe('Cloudflare R2 & Queue helpers', () => {
  beforeEach(() => {
    state.reportsMap.clear();
    state.photosMap.clear();
  });

  it('places an eight-digit DNI near the start of private photo keys', () => {
    const keys = studentPhotoKeys('school-1', 'student-1', 1, 'uuid-1', 'image/jpeg', '00123456');
    expect(keys.r2ImageKey).toBe('photos/00123456-school-1/student-1/v1-uuid-1-original.jpg');
    expect(keys.r2ThumbnailKey).toBe('photos/00123456-school-1/student-1/v1-uuid-1-thumb.jpg');
  });
  it('keeps the existing private key layout when no valid DNI is available', () => {
    expect(studentPhotoKeys('school-1', 'student-1', 1, 'uuid-1', 'image/jpeg', '../bad').r2ImageKey)
      .toBe('photos/school-1/student-1/v1-uuid-1-original.jpg');
  });

  it('stores and reads private student photos in R2 with no-store cache policy', async () => {
    const bucket = getPhotosBucket()!;
    const keys = await storeStudentPhotoInR2({
      bucket,
      schoolId: 'school-1',
      studentId: 'student-1',
      version: 2,
      photoUuid: 'uuid-1',
      mimeType: 'image/jpeg',
      sanitizedBuffer: Buffer.from('original-bytes'),
      thumbnailBuffer: Buffer.from('thumb-bytes'),
    });

    expect(state.photosMap.get(keys.r2ImageKey)?.cacheControl).toBe('private, no-store');
    expect(state.photosMap.get(keys.r2ThumbnailKey)?.cacheControl).toBe('private, no-store');

    const loaded = await loadStoredPhotoBytes({ r2Key: keys.r2ImageKey, dbBuffer: null });
    expect(loaded?.toString('utf8')).toBe('original-bytes');

    await deleteStudentPhotosFromR2([keys.r2ImageKey, keys.r2ThumbnailKey]);
    expect(state.photosMap.size).toBe(0);
  });

  it('reads R2 report objects and signals ExportPendingError (HTTP 202 + ValidationError) while queued', async () => {
    const clock = new ControlledTestClock('2026-06-15T12:00:00.000Z');
    const row = {
      id: 'exp-1',
      school_id: 'school-1',
      actor_id: 'actor-1',
      student_id: null,
      file_name: 'reporte_asistencia_2026-06-15_2026-06-15.csv',
      mime_type: 'text/csv; charset=utf-8',
      file_content: null,
      r2_object_key: 'reports/school-1/exp-1.csv',
      download_token: 'tok',
      expires_at: '2026-06-16T12:00:00.000Z',
      status: 'PENDING',
    };

    const pool = {
      query: vi.fn(async (sql: string) => {
        if (sql.includes('FROM app.accounts')) return { rows: [{ id: 'actor-1', active: true }] };
        if (sql.includes('FROM app.exports')) return { rows: [row] };
        if (sql.includes('FROM app.account_roles')) return { rows: [{ '?column?': 1 }] };
        return { rows: [] };
      }),
    } as unknown as Pool;

    const service = new ReportService(pool, clock);
    await expect(service.downloadExport('school-1', 'actor-1', 'tok', 'exp-1')).rejects.toSatisfy(
      (err: unknown) => err instanceof ExportPendingError && err instanceof ValidationError && err.statusCode === 202
    );

    const csvBytes = encodeReportBytes('text/csv; charset=utf-8', 'alumno,estado\nAna,PRESENT\n');
    const { getReportsBucket } = await import('../../src/server/reports/report_storage.js');
    await storeReportInR2(getReportsBucket()!, row.r2_object_key, row.mime_type, csvBytes);
    const rawR2 = await readReportFromR2(getReportsBucket()!, row.r2_object_key);
    expect(decodeReportBytesToContent(row.mime_type, rawR2!)).toContain('Ana,PRESENT');

    row.status = 'READY';
    const downloaded = await service.downloadExport('school-1', 'actor-1', 'tok', 'exp-1');
    expect(downloaded.mimeType).toBe('text/csv; charset=utf-8');
    expect(downloaded.fileContent).toContain('Ana,PRESENT');
  });
});
