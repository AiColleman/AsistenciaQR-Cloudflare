export interface BackupObjectReference {
  bucket: 'PHOTOS' | 'REPORTS';
  key: string;
  checksum: string | null;
}

// Run on the same dedicated transaction used to export the PostgreSQL snapshot.
const INVENTORY_SQL = `
  SELECT 'PHOTOS' AS bucket, x.object_key, NULL::text AS checksum, false AS logical_card_path
    FROM app.student_photos p
    CROSS JOIN LATERAL (VALUES (p.r2_image_key), (p.r2_thumbnail_key)) x(object_key)
    WHERE x.object_key IS NOT NULL
  UNION ALL
  SELECT 'REPORTS', pdf_artifact_path, pdf_checksum, true
    FROM app.student_qr_credentials WHERE pdf_artifact_path IS NOT NULL
  UNION ALL
  SELECT 'REPORTS', x.object_key, x.checksum, true
    FROM app.card_batches b
    CROSS JOIN LATERAL (VALUES (b.pdf_artifact_path, b.pdf_checksum), (b.pvc_artifact_path, b.pvc_checksum))
      x(object_key, checksum) WHERE x.object_key IS NOT NULL
  UNION ALL
  SELECT 'REPORTS', r2_object_key, r2_checksum, false
    FROM app.family_flyer_batches WHERE r2_object_key IS NOT NULL
  UNION ALL
  SELECT 'REPORTS', r2_object_key, NULL::text, false
    FROM app.exports WHERE status = 'READY' AND r2_object_key IS NOT NULL
  UNION ALL
  SELECT 'PHOTOS', archive_key, NULL::text, false
    FROM app.photo_import_jobs
    WHERE archive_ready AND status IN ('PREVIEWED', 'COMMITTED') AND expires_at > transaction_timestamp()
`;

export async function listBackupObjectReferences(
  query: (sql: string) => Promise<{ rows: unknown[] }>,
): Promise<BackupObjectReference[]> {
  const result = await query(INVENTORY_SQL);
  const unique = new Map<string, BackupObjectReference>();
  for (const item of result.rows) {
    if (!item || typeof item !== 'object' || !('bucket' in item) || !('object_key' in item) ||
        !('checksum' in item) || !('logical_card_path' in item)) throw new Error('Invalid backup reference');
    if ((item.bucket !== 'PHOTOS' && item.bucket !== 'REPORTS') ||
        typeof item.object_key !== 'string' || !item.object_key || Buffer.byteLength(item.object_key) > 1024 ||
        /[\x00-\x1f\\]/.test(item.object_key) || typeof item.logical_card_path !== 'boolean' ||
        (item.checksum !== null && (typeof item.checksum !== 'string' || !/^[a-f0-9]{64}$/.test(item.checksum)))) {
      throw new Error('Invalid backup reference');
    }
    let key = item.object_key;
    if (item.logical_card_path) {
      if (item.bucket !== 'REPORTS' || item.checksum === null ||
          !/^\/storage\/schools\/[a-zA-Z0-9-]+\/(cards|batches|batch-prints)\/[a-zA-Z0-9-]+\.pdf$/.test(key)) {
        throw new Error('Invalid backup card reference');
      }
      key = 'credentials' + key.slice('/storage'.length);
    }
    const id = JSON.stringify([item.bucket, key]);
    const previous = unique.get(id);
    if (previous && previous.checksum && item.checksum && previous.checksum !== item.checksum) {
      throw new Error('Conflicting backup checksums');
    }
    unique.set(id, { bucket: item.bucket, key, checksum: previous?.checksum ?? item.checksum });
  }
  return [...unique.values()].sort((a, b) => a.bucket.localeCompare(b.bucket) || a.key.localeCompare(b.key));
}
