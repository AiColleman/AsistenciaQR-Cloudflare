CREATE TABLE app.photo_import_jobs (
  id UUID PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES app.schools(id),
  academic_year_id UUID NOT NULL REFERENCES app.academic_years(id),
  actor_id UUID NOT NULL REFERENCES app.accounts(id),
  actor_epoch BIGINT NOT NULL,
  replace_existing BOOLEAN NOT NULL DEFAULT FALSE,
  archive_key TEXT NOT NULL,
  archive_ready BOOLEAN NOT NULL DEFAULT FALSE,
  snapshot_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PREVIEWED' CHECK (status IN ('PREVIEWED','COMMITTED','EXPIRED')),
  missing_count INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()+interval '24 hours',
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE app.photo_import_items (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES app.photo_import_jobs(id) ON DELETE CASCADE,
  student_id UUID REFERENCES app.students(id) ON DELETE SET NULL,
  expected_photo_id UUID,
  file_name TEXT NOT NULL,
  entry JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('READY','SKIPPED','REJECTED','PROCESSING','DONE','FAILED')),
  error_code TEXT,
  retryable BOOLEAN NOT NULL DEFAULT FALSE,
  attempts INTEGER NOT NULL DEFAULT 0,
  dispatch_after TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  lease_owner UUID,
  lease_until TIMESTAMPTZ,
  fence BIGINT NOT NULL DEFAULT 0,
  UNIQUE(job_id,file_name)
);
CREATE INDEX photo_import_pending ON app.photo_import_items(job_id,status);
GRANT SELECT,INSERT,UPDATE,DELETE ON app.photo_import_jobs,app.photo_import_items TO asistencia_app;
