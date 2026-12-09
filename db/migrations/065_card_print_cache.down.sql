DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM app.card_batches WHERE pvc_artifact_path IS NOT NULL) THEN
    RAISE EXCEPTION 'Remove or migrate print-cache references before reverting migration 065';
  END IF;
END $$;
ALTER TABLE app.card_batches DROP CONSTRAINT card_print_cache,DROP COLUMN pvc_artifact_path,DROP COLUMN pvc_checksum,DROP COLUMN print_snapshot_hash,DROP COLUMN pdf_crc32,DROP COLUMN pvc_crc32;
