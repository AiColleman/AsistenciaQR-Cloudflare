import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/server/contracts/errors.js';
import { encodeCardJpegWithPhoton, sanitizeWithPhoton } from '../../src/server/students/photon_sanitizer.js';

describe('Workers Photon image sanitizer', () => {
  it('strips EXIF metadata from JPEG and produces a smaller thumbnail', async () => {
    const rawWithExif = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#506478' } })
      .jpeg()
      .withExif({ IFD0: { Artist: 'CameraModel123456' } })
      .toBuffer();

    expect(rawWithExif.toString('binary')).toContain('CameraModel123456');

    const result = sanitizeWithPhoton(rawWithExif, 'image/jpeg');
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.sanitizedBuffer[0]).toBe(0xff);
    expect(result.sanitizedBuffer[1]).toBe(0xd8);
    expect(result.sanitizedBuffer.toString('binary')).not.toContain('Exif');
    expect(result.sanitizedBuffer.toString('binary')).not.toContain('CameraModel123456');

    const thumbMeta = await sharp(result.thumbnailBuffer).metadata();
    expect(thumbMeta.width).toBe(160);
    expect(thumbMeta.height).toBe(120);
  });

  it('sanitizes PNG and WebP and crops card JPEG to 228x330', async () => {
    const pngBuf = await sharp({ create: { width: 320, height: 240, channels: 4, background: '#6a1b2d' } }).png().toBuffer();
    const pngRes = sanitizeWithPhoton(pngBuf, 'image/png');
    expect(pngRes.mimeType).toBe('image/png');
    expect((await sharp(pngRes.thumbnailBuffer).metadata()).width).toBe(160);

    const webpBuf = await sharp({ create: { width: 400, height: 400, channels: 3, background: '#334455' } }).webp().toBuffer();
    const webpRes = sanitizeWithPhoton(webpBuf, 'image/webp');
    expect(webpRes.mimeType).toBe('image/webp');

    const cardBuf = encodeCardJpegWithPhoton(pngBuf, 228, 330, 87);
    const cardMeta = await sharp(cardBuf).metadata();
    expect(cardMeta.width).toBe(228);
    expect(cardMeta.height).toBe(330);
  });

  it('rejects corrupted payloads and mismatched mime types', () => {
    expect(() => sanitizeWithPhoton(Buffer.from('not-an-image'))).toThrow(ValidationError);
    expect(() => sanitizeWithPhoton(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/png')).toThrow(ValidationError);
  });
});
