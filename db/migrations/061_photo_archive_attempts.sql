ALTER TABLE app.photo_import_jobs ADD COLUMN archive_protocol TEXT NOT NULL DEFAULT 'LEGACY'
  CHECK (archive_protocol IN ('LEGACY','MULTIPART'));
CREATE TABLE app.photo_archive_attempts (
  id UUID PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES app.schools(id),
  academic_year_id UUID NOT NULL REFERENCES app.academic_years(id),
  job_id UUID REFERENCES app.photo_import_jobs(id) ON DELETE SET NULL,
  object_key TEXT NOT NULL UNIQUE,
  upload_id TEXT,
  state TEXT NOT NULL CHECK (state IN ('INITIALIZING','UPLOADING','COMPLETING','READY','ERASING')),
  lease_owner UUID,
  lease_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  CHECK (state IN ('INITIALIZING','ERASING') OR upload_id IS NOT NULL)
);
CREATE INDEX photo_archive_attempts_cleanup_idx ON app.photo_archive_attempts(state,updated_at);
GRANT ALL PRIVILEGES ON app.photo_archive_attempts TO asistencia_migrator;
GRANT SELECT,INSERT,UPDATE,DELETE ON app.photo_archive_attempts TO asistencia_app;
