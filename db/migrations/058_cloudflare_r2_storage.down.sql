ALTER TABLE app.student_photos
  DROP COLUMN IF EXISTS r2_thumbnail_key,
  DROP COLUMN IF EXISTS r2_image_key;

ALTER TABLE app.exports
  DROP COLUMN IF EXISTS request_payload,
  DROP COLUMN IF EXISTS r2_object_key;
