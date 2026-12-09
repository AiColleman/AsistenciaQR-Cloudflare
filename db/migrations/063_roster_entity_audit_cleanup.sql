-- Only roster deletion may erase audit for an entity that it actually deletes.
CREATE FUNCTION app.erase_roster_entity_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE audit_type text;
BEGIN
  IF TG_TABLE_SCHEMA <> 'app' THEN RAISE EXCEPTION 'invalid roster audit trigger'; END IF;
  IF current_setting('app.roster_erasure', true) IS DISTINCT FROM 'on' THEN RETURN OLD; END IF;
  audit_type := CASE TG_TABLE_NAME
    WHEN 'enrollments' THEN 'ENROLLMENT'
    WHEN 'students' THEN 'STUDENT'
    WHEN 'student_photos' THEN 'STUDENT_PHOTO'
    WHEN 'guardian_student_links' THEN 'GUARDIAN_STUDENT_LINK'
    WHEN 'family_activation_codes' THEN 'FAMILY_ACTIVATION_CODE'
    WHEN 'student_qr_credentials' THEN 'STUDENT_QR_CREDENTIAL'
    WHEN 'gate_days' THEN 'GATE_DAY'
    WHEN 'gate_entries' THEN 'GATE_ENTRY'
    WHEN 'class_sessions' THEN 'CLASS_SESSION'
    WHEN 'class_results' THEN 'CLASS_RESULT'
    WHEN 'session_transfers' THEN 'SESSION_TRANSFER'
    WHEN 'corrections' THEN 'CORRECTION'
    ELSE NULL END;
  IF audit_type IS NULL THEN RAISE EXCEPTION 'invalid roster audit trigger'; END IF;
  DELETE FROM app.audit_events a WHERE a.school_id = OLD.school_id
    AND a.object_type = audit_type AND a.object_id = OLD.id::text;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION app.erase_roster_entity_audit() FROM PUBLIC;
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.enrollments FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.students FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.student_photos FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.guardian_student_links FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.family_activation_codes FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.student_qr_credentials FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.gate_days FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.gate_entries FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.class_sessions FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.class_results FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.session_transfers FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
CREATE TRIGGER roster_audit_cleanup BEFORE DELETE ON app.corrections FOR EACH ROW EXECUTE FUNCTION app.erase_roster_entity_audit();
