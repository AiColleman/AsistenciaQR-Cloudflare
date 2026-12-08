import { describe, expect, it } from 'vitest';
import { buildZip } from '../../src/server/utils/xlsx_zip.js';
import { indexPhotoArchive, extractPhotoEntry, photoIdentifiers } from '../../src/server/students/photo_import_archive.js';

describe('bulk photo archive', () => {
  const zip = (names: string[]) => buildZip(names.map(name => ({ name, content: Buffer.from('synthetic photo') })));
  it('indexes and extracts without losing file identity', () => {
    const bytes = zip(['00123456.JPG']);
    const [entry] = indexPhotoArchive(bytes);
    expect(entry.name).toBe('00123456.JPG');
    expect(extractPhotoEntry(bytes.subarray(entry.offset, entry.offset + entry.length), entry).toString()).toBe('synthetic photo');
    expect(photoIdentifiers([entry])).toEqual(new Map([['00123456.JPG', '00123456']]));
  });
  it('rejects unsafe paths, duplicate names, encryption and oversized entries', () => {
    expect(() => indexPhotoArchive(zip(['../one.jpg']))).toThrow();
    expect(() => indexPhotoArchive(zip(['a.jpg', 'A.jpg']))).toThrow();
    const bytes = zip(['one.jpg']);
    bytes.writeUInt16LE(1, bytes.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) + 8);
    expect(() => indexPhotoArchive(bytes)).toThrow();
    expect(() => indexPhotoArchive(buildZip([{ name: 'big.jpg', content: Buffer.alloc(2 * 1024 * 1024 + 1) }]))).toThrow();
  });
  it('rejects truncation, tampered bytes, duplicate identifiers and invalid mappings', () => {
    const bytes = zip(['1.jpg', '2.jpg']), entries = indexPhotoArchive(bytes);
    expect(() => indexPhotoArchive(bytes.subarray(0, bytes.length - 5))).toThrow();
    const e = { ...entries[0], crc: 0 };
    expect(() => extractPhotoEntry(bytes.subarray(e.offset, e.offset + e.length), e)).toThrow();
    const map = { name: 'mapping.csv', bytes: Buffer.from('identifier,file\n00123456,1.jpg\n00234567,2.jpg\n') };
    expect(photoIdentifiers(entries, map).get('1.jpg')).toBe('00123456');
    expect(() => photoIdentifiers(entries, { ...map, bytes: Buffer.from('identifier,file\n00123456,1.jpg\n00123456,2.jpg') })).toThrow();
    expect(() => photoIdentifiers(entries, { ...map, bytes: Buffer.from('identifier,file\n00123456,missing.jpg') })).toThrow();
  });
});
