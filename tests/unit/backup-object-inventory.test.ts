import { describe, expect, it } from 'vitest';
import { listBackupObjectReferences } from '../../src/server/operations/backup_object_inventory.js';

describe('backup object inventory', () => {
  it('maps private photo keys and logical card paths, and deduplicates references', async () => {
    const checksum = 'a'.repeat(64);
    const query = async () => ({ rows: [
      { bucket: 'PHOTOS', object_key: 'photos/synthetic/photo.jpg', checksum: null, logical_card_path: false },
      { bucket: 'REPORTS', object_key: '/storage/schools/synthetic/cards/card.pdf', checksum, logical_card_path: true },
      { bucket: 'REPORTS', object_key: '/storage/schools/synthetic/cards/card.pdf', checksum, logical_card_path: true },
    ] });
    expect(await listBackupObjectReferences(query)).toEqual([
      { bucket: 'PHOTOS', key: 'photos/synthetic/photo.jpg', checksum: null },
      { bucket: 'REPORTS', key: 'credentials/schools/synthetic/cards/card.pdf', checksum },
    ]);
  });

  it('fails rather than dropping malformed references or conflicting checksums', async () => {
    const invalid = async () => ({ rows: [
      { bucket: 'REPORTS', object_key: '/wrong/file.pdf', checksum: 'a'.repeat(64), logical_card_path: true },
    ] });
    await expect(listBackupObjectReferences(invalid)).rejects.toThrow();
    const conflict = async () => ({ rows: [
      { bucket: 'REPORTS', object_key: 'family/file.enc', checksum: 'a'.repeat(64), logical_card_path: false },
      { bucket: 'REPORTS', object_key: 'family/file.enc', checksum: 'b'.repeat(64), logical_card_path: false },
    ] });
    await expect(listBackupObjectReferences(conflict)).rejects.toThrow();
  });
});
