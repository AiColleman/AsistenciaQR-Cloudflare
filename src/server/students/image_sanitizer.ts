import { ValidationError } from '../contracts/errors.js';
import { getCloudflareEnv } from '../db/cloudflare_env.js';
import {
  detectSupportedPhotoMime,
  MAX_PHOTO_BYTES,
  sanitizeWithPhoton,
  type SanitizedImageResult,
} from './photon_sanitizer.js';

export { MAX_PHOTO_BYTES, type SanitizedImageResult };

/** Decode bounded pixels and encode new images; metadata and appended bytes never survive. */
export async function sanitizeAndStripExif(buffer: Buffer, declaredMimeType?: string): Promise<SanitizedImageResult> {
  const mime = detectSupportedPhotoMime(buffer, declaredMimeType);
  if (getCloudflareEnv()) {
    return sanitizeWithPhoton(buffer, mime);
  }

  try {
    const { default: sharp } = await import('sharp');
    const decoder = sharp(buffer, { limitInputPixels: 20_000_000, failOn: 'warning', animated: false });
    const meta = await decoder.metadata();
    if ((meta.pages ?? 1) !== 1 || !meta.width || !meta.height) throw new Error('Unsupported image');
    const image = decoder.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });
    // sharp strips all metadata unless explicitly asked to retain it.
    const encode = (pipeline: ReturnType<typeof sharp>) =>
      mime === 'image/jpeg'
        ? pipeline.jpeg({ quality: 85 })
        : mime === 'image/png'
          ? pipeline.png()
          : pipeline.webp({ quality: 85 });
    const sanitizedBuffer = await encode(image.clone()).toBuffer();
    const thumbnailBuffer = await encode(
      image.clone().resize({ width: 160, height: 160, fit: 'inside', withoutEnlargement: true })
    ).toBuffer();
    if (sanitizedBuffer.length > MAX_PHOTO_BYTES) throw new Error('Output exceeds limit');
    return { sanitizedBuffer, thumbnailBuffer, mimeType: mime, byteSize: sanitizedBuffer.length };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError('La fotografía está dañada o excede los límites permitidos.');
  }
}
