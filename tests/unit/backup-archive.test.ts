import { describe, expect, it } from 'vitest';
import { createBackupArchive, openBackupArchive } from '../../src/server/operations/backup_archive.js';

const key = Buffer.alloc(32, 11);
const source = {
  databaseDump: Buffer.from('synthetic PostgreSQL dump'),
  objects: [
    { bucket: 'photos', key: 'photos/synthetic.jpg', bytes: Buffer.from([0, 1, 127, 255]) },
    { bucket: 'reports', key: 'cards/synthetic.pdf', bytes: Buffer.from('%PDF-synthetic') },
  ],
};

describe('authenticated backup archive', () => {
  it('round-trips the database dump and every binary object', () => {
    expect(openBackupArchive(createBackupArchive(source, key), key)).toEqual(source);
  });

  it('rejects invalid keys and wrong keys', () => {
    expect(() => createBackupArchive(source, Buffer.alloc(0))).toThrow();
    const archive = createBackupArchive(source, key);
    expect(() => openBackupArchive(archive, Buffer.alloc(32, 12))).toThrow();
  });

  it('rejects modified or truncated encrypted content', () => {
    const archive = createBackupArchive(source, key);
    const modified = Buffer.from(archive);
    modified[modified.length - 1] ^= 1;
    expect(() => openBackupArchive(modified, key)).toThrow();
    expect(() => openBackupArchive(archive.subarray(0, archive.length - 5), key)).toThrow();
  });

  it('rejects missing dump and duplicate object identities', () => {
    expect(() => createBackupArchive({ ...source, databaseDump: Buffer.alloc(0) }, key)).toThrow();
    expect(() => createBackupArchive({ ...source, objects: [source.objects[0], source.objects[0]] }, key)).toThrow();
  });

  it('rejects oversized content and archives before decoding', () => {
    const huge = Buffer.alloc(9 * 1024 * 1024);
    expect(() => createBackupArchive({ databaseDump: huge, objects: [] }, key)).toThrow(/size/i);
    expect(() => openBackupArchive(huge, key)).toThrow(/size/i);
  });

  it('rejects archives with excessive object counts', () => {
    const objects = Array.from({ length: 1500 }, (_, index) => ({
      bucket: 'photos', key: String(index), bytes: Buffer.alloc(0),
    }));
    expect(() => createBackupArchive({ databaseDump: Buffer.from('x'), objects }, key)).toThrow(/size/i);
  });
});
