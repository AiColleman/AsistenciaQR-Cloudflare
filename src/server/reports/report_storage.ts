import { REPORT_XLSX_MIME, REPORT_ZIP_MIME } from '../contracts/dtos/school_reports.js';
import { getCloudflareEnv, type CloudflareQueueBinding, type CloudflareR2BucketBinding } from '../db/cloudflare_env.js';

export interface ReportQueueMessage {
  exportId: string;
  schoolId: string;
  actorId: string;
}

export function getReportsBucket(): CloudflareR2BucketBinding | undefined {
  return getCloudflareEnv()?.REPORTS_BUCKET;
}

export function getReportsQueue(): CloudflareQueueBinding<ReportQueueMessage> | undefined {
  return getCloudflareEnv()?.REPORTS_QUEUE as CloudflareQueueBinding<ReportQueueMessage> | undefined;
}

export function encodeReportBytes(mimeType: string, fileContent: string): Uint8Array {
  if (mimeType === 'application/pdf') {
    return new Uint8Array(Buffer.from(fileContent, 'latin1'));
  }
  if (mimeType === REPORT_XLSX_MIME || mimeType === REPORT_ZIP_MIME) {
    return new Uint8Array(Buffer.from(fileContent, 'base64'));
  }
  return new Uint8Array(Buffer.from(fileContent, 'utf8'));
}

export function decodeReportBytesToContent(mimeType: string, bytes: ArrayBuffer): string {
  const buf = Buffer.from(bytes);
  if (mimeType === 'application/pdf') {
    return buf.toString('latin1');
  }
  if (mimeType === REPORT_XLSX_MIME || mimeType === REPORT_ZIP_MIME) {
    return buf.toString('base64');
  }
  return buf.toString('utf8');
}

export async function storeReportInR2(
  bucket: CloudflareR2BucketBinding,
  objectKey: string,
  mimeType: string,
  bytes: Uint8Array
): Promise<void> {
  await bucket.put(objectKey, bytes, {
    httpMetadata: {
      contentType: mimeType,
      cacheControl: 'private, no-store',
    },
  });
}

export async function readReportFromR2(
  bucket: CloudflareR2BucketBinding,
  objectKey: string
): Promise<ArrayBuffer | null> {
  const object = await bucket.get(objectKey);
  if (!object) return null;
  return object.arrayBuffer();
}
