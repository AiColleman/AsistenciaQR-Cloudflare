import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export interface BackupArchiveContents {
  databaseDump: Buffer;
  objects: Array<{ bucket: string; key: string; bytes: Buffer }>;
}

const MAGIC = Buffer.from('AQRBACK1');
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const MAX_CONTENT_BYTES = 4 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 8 * 1024 * 1024;
const MAX_OBJECTS = 1024;

function assertKey(key: Buffer): void {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Backup key must be 32 bytes');
}

function validate(contents: BackupArchiveContents): void {
  if (!Buffer.isBuffer(contents.databaseDump) || contents.databaseDump.length === 0 || !Array.isArray(contents.objects)) {
    throw new Error('Invalid backup contents');
  }
  const identities = new Set<string>();
  if (contents.objects.length > MAX_OBJECTS) throw new Error('Backup content size exceeds object limit');
  let size = contents.databaseDump.length;
  for (const object of contents.objects) {
    if (!object || typeof object.bucket !== 'string' || !object.bucket ||
        typeof object.key !== 'string' || !object.key || !Buffer.isBuffer(object.bytes)) {
      throw new Error('Invalid backup object');
    }
    const identity = JSON.stringify([object.bucket, object.key]);
    if (identities.has(identity)) throw new Error('Duplicate backup object');
    identities.add(identity);
    size += object.bytes.length + Buffer.byteLength(object.bucket) + Buffer.byteLength(object.key);
    if (size > MAX_CONTENT_BYTES) throw new Error('Backup content size exceeds limit');
  }
  if (size > MAX_CONTENT_BYTES) throw new Error('Backup content size exceeds limit');
}

export function createBackupArchive(contents: BackupArchiveContents, key: Buffer): Buffer {
  assertKey(key);
  validate(contents);
  const payload = Buffer.from(JSON.stringify({
    databaseDump: contents.databaseDump.toString('base64'),
    objects: contents.objects.map(object => ({ ...object, bytes: object.bytes.toString('base64') })),
  }));
  if (payload.length + MAGIC.length + IV_LENGTH + TAG_LENGTH > MAX_ARCHIVE_BYTES) {
    throw new Error('Backup archive size exceeds limit');
  }
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(MAGIC);
  const ciphertext = Buffer.concat([cipher.update(payload), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), ciphertext]);
}

function decode(value: unknown): Buffer {
  if (typeof value !== 'string') throw new Error('Invalid archive encoding');
  const bytes = Buffer.from(value, 'base64');
  if (bytes.toString('base64') !== value) throw new Error('Invalid archive encoding');
  return bytes;
}

export function openBackupArchive(archive: Buffer, key: Buffer): BackupArchiveContents {
  assertKey(key);
  const prefixLength = MAGIC.length + IV_LENGTH + TAG_LENGTH;
  if (Buffer.isBuffer(archive) && archive.length > MAX_ARCHIVE_BYTES) throw new Error('Backup archive size exceeds limit');
  if (!Buffer.isBuffer(archive) || archive.length <= prefixLength || !archive.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error('Invalid backup archive');
  }
  const iv = archive.subarray(MAGIC.length, MAGIC.length + IV_LENGTH);
  const tag = archive.subarray(MAGIC.length + IV_LENGTH, prefixLength);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(MAGIC);
  decipher.setAuthTag(tag);
  const payload = Buffer.concat([decipher.update(archive.subarray(prefixLength)), decipher.final()]);
  const parsed: unknown = JSON.parse(payload.toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || !('databaseDump' in parsed) || !('objects' in parsed) ||
      !Array.isArray(parsed.objects)) throw new Error('Invalid backup payload');
  const result: BackupArchiveContents = {
    databaseDump: decode(parsed.databaseDump),
    objects: parsed.objects.map((object: unknown) => {
      if (!object || typeof object !== 'object' || !('bucket' in object) || !('key' in object) || !('bytes' in object) ||
          typeof object.bucket !== 'string' || typeof object.key !== 'string') throw new Error('Invalid backup object');
      return { bucket: object.bucket, key: object.key, bytes: decode(object.bytes) };
    }),
  };
  validate(result);
  return result;
}
