DROP TRIGGER IF EXISTS photo_import_audit_cleanup ON app.photo_import_jobs;
DROP TRIGGER IF EXISTS roster_import_audit_cleanup ON app.import_jobs;
DROP FUNCTION IF EXISTS app.erase_roster_import_audit();
