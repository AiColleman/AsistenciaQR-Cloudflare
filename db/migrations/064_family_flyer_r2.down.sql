-- Never discard the only reference to an offloaded encrypted artifact.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM app.family_flyer_batches WHERE r2_object_key IS NOT NULL) THEN
    RAISE EXCEPTION 'Restore encrypted family artifacts from R2 before rolling back migration 064';
  END IF;
END $$;
REVOKE UPDATE (encrypted_pdf,r2_object_key,r2_checksum) ON app.family_flyer_batches FROM asistencia_app;
ALTER TABLE app.family_flyer_batches
  DROP CONSTRAINT family_flyer_artifact_storage,
  DROP COLUMN r2_object_key,
  DROP COLUMN r2_checksum,
  ALTER COLUMN encrypted_pdf SET NOT NULL;
