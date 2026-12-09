ALTER TABLE app.card_batches
  ADD COLUMN pvc_artifact_path TEXT,
  ADD COLUMN pvc_checksum TEXT,
  ADD COLUMN print_snapshot_hash TEXT,
  ADD COLUMN pdf_crc32 BIGINT CHECK (pdf_crc32 BETWEEN 0 AND 4294967295),
  ADD COLUMN pvc_crc32 BIGINT CHECK (pvc_crc32 BETWEEN 0 AND 4294967295),
  ADD CONSTRAINT card_print_cache CHECK (
    (pvc_artifact_path IS NULL AND pvc_checksum IS NULL AND print_snapshot_hash IS NULL)
    OR (pvc_artifact_path IS NOT NULL AND pvc_checksum IS NOT NULL AND pvc_checksum ~ '^[a-f0-9]{64}$'
      AND print_snapshot_hash IS NOT NULL AND print_snapshot_hash ~ '^[a-f0-9]{32}$'
      AND pdf_crc32 IS NOT NULL AND pvc_crc32 IS NOT NULL
      AND pvc_artifact_path='/storage/schools/'||school_id::text||'/batch-prints/'||id::text||'.pdf')
  );
