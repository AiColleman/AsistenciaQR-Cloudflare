import { inflateRawSync } from 'node:zlib';
import { ValidationError } from '../contracts/errors.js';
import { parseSpreadsheet } from './spreadsheet_parser.js';

export const MAX_PHOTO_ZIP_BYTES = 20 * 1024 * 1024;
export interface PhotoArchiveEntry { name: string; offset: number; length: number; size: number; method: number; crc: number }
const invalid = () => new ValidationError('ZIP inválido: usa hasta 1000 JPG, PNG o WebP, de 2 MB por foto, sin carpetas ni cifrado.');
const safeName = (s: string) => s.length <= 180 && !/[\\/\x00-\x1f]/.test(s) && s !== '.' && s !== '..' && s.trim() === s;

/** Reads central metadata only; image decoding is deferred to bounded background jobs. */
export function indexPhotoArchive(bytes: Buffer): PhotoArchiveEntry[] {
  try {
    if (bytes.length > MAX_PHOTO_ZIP_BYTES || bytes.length < 22) throw invalid();
    let end = bytes.length - 22;
    while (end >= Math.max(0, bytes.length - 65557) && (bytes.readUInt32LE(end) !== 0x06054b50 || end + 22 + bytes.readUInt16LE(end + 20) !== bytes.length)) end--;
    if (end < 0 || bytes.readUInt32LE(end) !== 0x06054b50) throw invalid();
    const count = bytes.readUInt16LE(end + 10), start = bytes.readUInt32LE(end + 16);
    if (!count || count > 1000 || bytes.readUInt16LE(end + 4) || bytes.readUInt16LE(end + 6) || bytes.readUInt16LE(end + 8) !== count || start + bytes.readUInt32LE(end + 12) !== end) throw invalid();
    const entries: PhotoArchiveEntry[] = [], names = new Set<string>();
    let pos = start, total = 0;
    for (let i = 0; i < count; i++) {
      if (pos + 46 > end || bytes.readUInt32LE(pos) !== 0x02014b50) throw invalid();
      const flags = bytes.readUInt16LE(pos + 8), method = bytes.readUInt16LE(pos + 10), length = bytes.readUInt32LE(pos + 20), size = bytes.readUInt32LE(pos + 24);
      const n = bytes.readUInt16LE(pos + 28), local = bytes.readUInt32LE(pos + 42);
      const next = pos + 46 + n + bytes.readUInt16LE(pos + 30) + bytes.readUInt16LE(pos + 32);
      if (next > end || flags & 0x41 || ![0, 8].includes(method) || !size || size > 2 * 1024 * 1024 || !length || length > 2 * 1024 * 1024 + 65536 || local + 30 > start || bytes.readUInt16LE(pos + 34)) throw invalid();
      const name = bytes.subarray(pos + 46, pos + 46 + n).toString('utf8');
      if (!safeName(name) || !/\.(jpe?g|png|webp)$/i.test(name) || names.has(name.toLowerCase())) throw invalid();
      names.add(name.toLowerCase());
      if (bytes.readUInt32LE(local) !== 0x04034b50 || bytes.readUInt16LE(local + 8) !== method || bytes.readUInt16LE(local + 6) !== flags) throw invalid();
      const ln = bytes.readUInt16LE(local + 26), offset = local + 30 + ln + bytes.readUInt16LE(local + 28);
      if (bytes.subarray(local + 30, local + 30 + ln).toString('utf8') !== name || offset + length > start) throw invalid();
      total += size;
      if (total > 512 * 1024 * 1024 || entries.some(e => offset < e.offset + e.length && offset + length > e.offset)) throw invalid();
      entries.push({ name, offset, length, size, method, crc: bytes.readUInt32LE(pos + 16) }); pos = next;
    }
    if (pos !== end) throw invalid();
    return entries;
  } catch { throw invalid(); }
}

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let v = i; for (let j = 0; j < 8; j++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
  return v >>> 0;
});
export function extractPhotoEntry(compressed: Buffer, entry: PhotoArchiveEntry): Buffer {
  try {
    const data = entry.method === 0 ? compressed : inflateRawSync(compressed, { maxOutputLength: 2 * 1024 * 1024 });
    let crc = 0xffffffff; for (const value of data) crc = crcTable[(crc ^ value) & 255] ^ (crc >>> 8);
    if (data.length !== entry.size || ((crc ^ 0xffffffff) >>> 0) !== entry.crc) throw invalid();
    return data;
  } catch { throw new ValidationError('La fotografía está dañada o excede el límite.'); }
}

export function photoIdentifiers(entries: PhotoArchiveEntry[], mapping?: { name: string; bytes: Buffer }): Map<string, string> {
  if (mapping && mapping.bytes.length > 1024 * 1024) throw new ValidationError('La relación Excel o CSV debe pesar hasta 1 MB.');
  const files = new Set(entries.map(e => e.name));
  const rows = mapping ? parseSpreadsheet(mapping.name, mapping.bytes) : undefined;
  if (rows && (rows.headers.length !== 2 || rows.headers[0] !== 'identifier' || rows.headers[1] !== 'file' || rows.rows.length > 1000)) throw new ValidationError('Usa las columnas identifier y file, con el DNI del estudiante guardado como texto.');
  const pairs = rows ? rows.rows.map(r => [r.file, r.identifier]) : entries.map(e => [e.name, e.name.replace(/\.[^.]+$/, '')]);
  const result = new Map<string, string>(), identifiers = new Set<string>();
  for (const [name, id] of pairs) {
    if (!files.has(name) || result.has(name) || !id || id.length > 100 || identifiers.has(id)) throw new ValidationError('La relación contiene identificadores duplicados, vacíos o archivos inexistentes.');
    result.set(name, id); identifiers.add(id);
  }
  return result;
}
