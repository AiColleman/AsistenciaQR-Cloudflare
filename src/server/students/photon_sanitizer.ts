import { PhotonImage, SamplingFilter, crop, resize } from '@cf-wasm/photon';
import { ValidationError } from '../contracts/errors.js';

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_INPUT_PIXELS = 20_000_000;

export type SupportedPhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface SanitizedImageResult {
  sanitizedBuffer: Buffer;
  thumbnailBuffer: Buffer;
  mimeType: SupportedPhotoMime;
  byteSize: number;
}

export function detectSupportedPhotoMime(buffer: Buffer, declaredMimeType?: string): SupportedPhotoMime {
  if (!buffer?.length || buffer.length > MAX_PHOTO_BYTES) {
    throw new ValidationError('La fotografía debe pesar entre 1 byte y 2 MB.');
  }
  const mime: SupportedPhotoMime | null =
    buffer[0] === 0xff && buffer[1] === 0xd8
      ? 'image/jpeg'
      : buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? 'image/png'
        : buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP'
          ? 'image/webp'
          : null;

  if (!mime || (declaredMimeType && declaredMimeType !== mime)) {
    throw new ValidationError('Solo se permiten fotografías JPEG, PNG o WebP con formato válido.');
  }
  return mime;
}

function fitInside(width: number, height: number, maxSize: number): { width: number; height: number } {
  if (width <= maxSize && height <= maxSize) {
    return { width, height };
  }
  const scale = Math.min(maxSize / width, maxSize / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function encodePhoton(image: PhotonImage, mime: SupportedPhotoMime): Buffer {
  if (mime === 'image/jpeg') return Buffer.from(image.get_bytes_jpeg(85));
  if (mime === 'image/png') return Buffer.from(image.get_bytes());
  return Buffer.from(image.get_bytes_webp());
}

export function sanitizeWithPhoton(buffer: Buffer, declaredMimeType?: string): SanitizedImageResult {
  const mime = detectSupportedPhotoMime(buffer, declaredMimeType);
  let source: PhotonImage | null = null;
  let fullImage: PhotonImage | null = null;
  let thumbImage: PhotonImage | null = null;

  try {
    source = PhotonImage.new_from_byteslice(new Uint8Array(buffer));
    const width = source.get_width();
    const height = source.get_height();
    if (!width || !height || width * height > MAX_INPUT_PIXELS) {
      throw new Error('Unsupported dimensions');
    }

    const fullDims = fitInside(width, height, 1600);
    const working =
      fullDims.width !== width || fullDims.height !== height
        ? (fullImage = resize(source, fullDims.width, fullDims.height, SamplingFilter.Lanczos3))
        : source;

    const sanitizedBuffer = encodePhoton(working, mime);
    if (!sanitizedBuffer.length || sanitizedBuffer.length > MAX_PHOTO_BYTES) {
      throw new Error('Output exceeds limit');
    }

    const thumbDims = fitInside(fullDims.width, fullDims.height, 160);
    const thumbTarget =
      thumbDims.width !== fullDims.width || thumbDims.height !== fullDims.height
        ? (thumbImage = resize(working, thumbDims.width, thumbDims.height, SamplingFilter.Lanczos3))
        : working;
    const thumbnailBuffer = encodePhoton(thumbTarget, mime);

    return {
      sanitizedBuffer,
      thumbnailBuffer,
      mimeType: mime,
      byteSize: sanitizedBuffer.length,
    };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError('La fotografía está dañada o excede los límites permitidos.');
  } finally {
    thumbImage?.free();
    fullImage?.free();
    source?.free();
  }
}

export function encodeCardJpegWithPhoton(buffer: Buffer, targetWidth: number, targetHeight: number, quality = 87): Buffer {
  detectSupportedPhotoMime(buffer);
  let source: PhotonImage | null = null;
  let scaled: PhotonImage | null = null;
  let cropped: PhotonImage | null = null;

  try {
    source = PhotonImage.new_from_byteslice(new Uint8Array(buffer));
    const w = source.get_width();
    const h = source.get_height();
    if (!w || !h || w * h > MAX_INPUT_PIXELS) {
      throw new Error('Unsupported dimensions');
    }
    const scale = Math.max(targetWidth / w, targetHeight / h);
    const scaledW = Math.max(targetWidth, Math.round(w * scale));
    const scaledH = Math.max(targetHeight, Math.round(h * scale));
    scaled = resize(source, scaledW, scaledH, SamplingFilter.Lanczos3);
    const left = Math.max(0, Math.floor((scaledW - targetWidth) / 2));
    const top = Math.max(0, Math.floor((scaledH - targetHeight) / 2));
    cropped = crop(scaled, left, top, left + targetWidth, top + targetHeight);
    return Buffer.from(cropped.get_bytes_jpeg(quality));
  } finally {
    cropped?.free();
    scaled?.free();
    source?.free();
  }
}
