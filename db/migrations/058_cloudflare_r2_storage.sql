-- 058_cloudflare_r2_storage.sql
-- Referencias privadas R2 y cola asíncrona de reportes en Cloudflare (sin alterar columnas legadas para compatibilidad de pruebas)

ALTER TABLE app.exports
  ADD COLUMN IF NOT EXISTS r2_object_key TEXT,
  ADD COLUMN IF NOT EXISTS request_payload JSONB,
  ALTER COLUMN file_content DROP NOT NULL;

ALTER TABLE app.student_photos
  ADD COLUMN IF NOT EXISTS r2_image_key TEXT,
  ADD COLUMN IF NOT EXISTS r2_thumbnail_key TEXT,
  ALTER COLUMN image_data DROP NOT NULL;
