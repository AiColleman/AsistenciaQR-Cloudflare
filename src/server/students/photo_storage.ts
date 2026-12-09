import { getCloudflareEnv, type CloudflareR2BucketBinding } from '../db/cloudflare_env.js';

export interface StoredPhotoKeys {
  r2ImageKey: string;
  r2ThumbnailKey: string;
}

export function studentPhotoKeys(schoolId: string, studentId: string, version: number, photoUuid: string, mimeType: string, dni?: string | null): StoredPhotoKeys {
  const prefix = dni && /^[0-9]{8}$/.test(dni) ? `${dni}-${schoolId}` : schoolId;
  const base = `photos/${prefix}/${studentId}/v${version}-${photoUuid}`;
  const ext = photoExtension(mimeType);
  return { r2ImageKey: `${base}-original.${ext}`, r2ThumbnailKey: `${base}-thumb.${ext}` };
}

function photoExtension(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

export function getPhotosBucket(): CloudflareR2BucketBinding | undefined {
  return getCloudflareEnv()?.PHOTOS_BUCKET;
}

export async function storeStudentPhotoInR2(params: {
  bucket: CloudflareR2BucketBinding;
  schoolId: string;
  studentId: string;
  version: number;
  photoUuid: string;
  mimeType: string;
  dni?: string | null;
  sanitizedBuffer: Buffer;
  thumbnailBuffer: Buffer;
}): Promise<StoredPhotoKeys> {
  const { r2ImageKey, r2ThumbnailKey } = studentPhotoKeys(params.schoolId, params.studentId, params.version, params.photoUuid, params.mimeType, params.dni);

  await params.bucket.put(r2ImageKey, new Uint8Array(params.sanitizedBuffer), {
    httpMetadata: { contentType: params.mimeType, cacheControl: 'private, no-store' },
  });
  try {
    await params.bucket.put(r2ThumbnailKey, new Uint8Array(params.thumbnailBuffer), {
      httpMetadata: { contentType: params.mimeType, cacheControl: 'private, no-store' },
    });
  } catch (error) {
    await params.bucket.delete(r2ImageKey).catch(() => {});
    throw error;
  }

  return { r2ImageKey, r2ThumbnailKey };
}

export async function deleteStudentPhotosFromR2(
  keys: Array<string | null | undefined>,
  bucket: CloudflareR2BucketBinding | undefined = getPhotosBucket()
): Promise<void> {
  if (!bucket) return;
  const clean = keys.filter((key): key is string => Boolean(key));
  if (clean.length === 0) return;
  await bucket.delete(clean);
}

export async function loadStoredPhotoBytes(params: {
  r2Key?: string | null;
  dbBuffer?: Buffer | Uint8Array | null;
  bucket?: CloudflareR2BucketBinding;
}): Promise<Buffer | null> {
  if (params.r2Key) {
    const bucket = params.bucket ?? getPhotosBucket();
    if (bucket) {
      const obj = await bucket.get(params.r2Key);
      if (obj) {
        return Buffer.from(await obj.arrayBuffer());
      }
    }
  }
  if (params.dbBuffer && params.dbBuffer.length > 0) {
    return Buffer.from(params.dbBuffer);
  }
  return null;
}
