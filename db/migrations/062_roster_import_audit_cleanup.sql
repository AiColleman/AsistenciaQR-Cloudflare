-- Only deletion of an attributable import can erase its associated audit entries.
-- The application keeps no direct DELETE privilege on the audit table.
CREATE FUNCTION app.erase_roster_import_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF TG_TABLE_SCHEMA <> 'app' THEN
    RAISE EXCEPTION 'invalid import audit trigger';
  END IF;
  IF TG_TABLE_NAME = 'photo_import_jobs' THEN
    DELETE FROM app.audit_events a
    WHERE a.school_id = OLD.school_id AND (
      (a.action = 'STUDENT_PHOTO_UPLOADED' AND a.object_type = 'STUDENT_PHOTO' AND a.details->>'jobId' = OLD.id::text)
      OR (a.action = 'PHOTO_IMPORT_CONFIRMED' AND a.object_type = 'PHOTO_IMPORT' AND a.object_id = OLD.id::text)
    );
  ELSIF TG_TABLE_NAME = 'import_jobs' AND OLD.kind IN ('ROSTER', 'ENROLLMENTS') THEN
    DELETE FROM app.audit_events a
    WHERE a.school_id = OLD.school_id AND a.object_type = 'IMPORT_JOB'
      AND a.action IN ('IMPORT_PREVIEWED', 'IMPORT_COMMITTED') AND a.object_id = OLD.id::text;
  ELSE
    RAISE EXCEPTION 'invalid import audit trigger';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION app.erase_roster_import_audit() FROM PUBLIC;
CREATE TRIGGER photo_import_audit_cleanup BEFORE DELETE ON app.photo_import_jobs
FOR EACH ROW EXECUTE FUNCTION app.erase_roster_import_audit();
CREATE TRIGGER roster_import_audit_cleanup BEFORE DELETE ON app.import_jobs
FOR EACH ROW WHEN (OLD.kind IN ('ROSTER', 'ENROLLMENTS')) EXECUTE FUNCTION app.erase_roster_import_audit();
