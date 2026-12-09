import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { loadFamilyFlyerArtifact } from '../../src/server/families/family_flyer_storage.js';
import { sealFamilyFlyerPdf } from '../../src/server/families/family_flyer_batch.js';

const school = '00000000-0000-4000-8000-000000000001';
const year = '00000000-0000-4000-8000-000000000002';
const id = '00000000-0000-4000-8000-000000000003';
const secret = 'synthetic-key-for-family-artifact-tests-123';

it.each([Buffer.from('%PDF-1.4 synthetic'), Buffer.from('504b0304', 'hex')])('offloads encrypted PDF/ZIP after commit and preserves exact replay bytes', async (pdf) => {
  const encrypted = sealFamilyFlyerPdf(pdf, secret, school, id);
  const sha = createHash('sha256').update(encrypted).digest('hex');
  const key = `family-flyers/${school}/${year}/${id}-${sha}.enc`;
  const objects = new Map<string, Buffer>();
  const pool = { query: vi.fn(async (_sql: string, _values?: unknown[]) => ({ rowCount: 1, rows: [{ id }] })) };
  const bucket = {
    put: vi.fn(async (key: string, bytes: Uint8Array) => { objects.set(key, Buffer.from(bytes)); }),
    get: vi.fn(async (key: string) => objects.has(key) ? { arrayBuffer: async () => new Uint8Array(objects.get(key)!).buffer } : null),
  };
  const row = { encrypted_pdf: encrypted, r2_object_key: null, r2_checksum: null };
  expect(await loadFamilyFlyerArtifact(pool as any, bucket as any, school, year, id, row, secret)).toEqual(pdf);
  expect(objects.get(key)).toEqual(encrypted);
  expect(objects.get(key)).not.toEqual(pdf);
  expect(pool.query.mock.calls[0][0]).toContain('encrypted_pdf=NULL');
  const stored = { encrypted_pdf: null, r2_object_key: key, r2_checksum: sha };
  expect(await loadFamilyFlyerArtifact(pool as any, bucket as any, school, year, id, stored, secret)).toEqual(pdf);
  expect(bucket.put).toHaveBeenCalledTimes(1);
  objects.set(key, Buffer.from('corrupt'));
  await expect(loadFamilyFlyerArtifact(pool as any, bucket as any, school, year, id, stored, secret)).rejects.toThrow();
  await expect(loadFamilyFlyerArtifact(pool as any, bucket as any, year, school, id, stored, secret)).rejects.toThrow();
});

it('retains durable staged bytes when upload or verification fails and refuses missing R2 objects', async () => {
  const encrypted = sealFamilyFlyerPdf(Buffer.from('%PDF-1.4'), secret, school, id);
  const pool = { query: vi.fn() };
  const bucket = { put: vi.fn(async (): Promise<void> => { throw new Error('offline'); }), get: vi.fn(async () => null) };
  const row = { encrypted_pdf: encrypted, r2_object_key: null, r2_checksum: null };
  await expect(loadFamilyFlyerArtifact(pool as any, bucket as any, school, year, id, row, secret)).rejects.toThrow();
  expect(pool.query).not.toHaveBeenCalled();
  expect(row.encrypted_pdf).toEqual(encrypted);
  bucket.put.mockResolvedValueOnce(undefined);
  await expect(loadFamilyFlyerArtifact(pool as any, bucket as any, school, year, id, row, secret)).rejects.toThrow();
  expect(pool.query).not.toHaveBeenCalled();
});
