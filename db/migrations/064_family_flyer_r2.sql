-- Encrypted bytes remain a durable staging copy until R2 readback succeeds.
ALTER TABLE app.family_flyer_batches
  ALTER COLUMN encrypted_pdf DROP NOT NULL,
  ADD COLUMN r2_object_key TEXT,
  ADD COLUMN r2_checksum TEXT,
  ADD CONSTRAINT family_flyer_artifact_storage CHECK (
    (encrypted_pdf IS NOT NULL AND r2_object_key IS NULL AND r2_checksum IS NULL)
    OR (encrypted_pdf IS NULL AND r2_object_key IS NOT NULL AND r2_checksum IS NOT NULL
      AND r2_checksum ~ '^[a-f0-9]{64}$'
      AND r2_object_key = 'family-flyers/' || school_id::text || '/' || academic_year_id::text || '/'
        || id::text || '-' || r2_checksum || '.enc')
  );
GRANT UPDATE (encrypted_pdf,r2_object_key,r2_checksum) ON app.family_flyer_batches TO asistencia_app;
