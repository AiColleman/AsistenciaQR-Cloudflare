CREATE TABLE app.student_photo_cleanup_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES app.schools(id) ON DELETE RESTRICT,
  object_key TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'PENDING' CHECK (state IN ('PENDING','PROCESSING','DONE')),
  lease_owner UUID,
  lease_until TIMESTAMPTZ,
  fence BIGINT NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  available_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (school_id, object_key)
);
CREATE INDEX student_photo_cleanup_pending_idx ON app.student_photo_cleanup_jobs(created_at) WHERE state <> 'DONE';
GRANT ALL PRIVILEGES ON app.student_photo_cleanup_jobs TO asistencia_migrator;
GRANT SELECT,INSERT,UPDATE,DELETE ON app.student_photo_cleanup_jobs TO asistencia_app;
