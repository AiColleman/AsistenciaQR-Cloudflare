# Bulk photo import

Scope: private Cloudflare demo. An active administrator with MFA selects an academic year. The photo belongs to the student's existing profile; the selected year limits which students can match. Individual photo upload remains available.

## Upload and review

`POST /api/v1/photo-imports?schoolId=<uuid>&academicYearId=<uuid>&replaceExisting=false`

Send same-origin multipart data with `Idempotency-Key: <uuid>`, `archive` (ZIP) and optional `mapping` (XLSX or CSV). A ZIP must contain flat JPG/PNG/WebP files. Bounds: 20 MiB archive, 1000 files, 2 MiB per image, 512 MiB declared total expansion. Larger collections use multiple uploads. Images are decoded, validated and stripped of metadata by the existing sanitizer in background jobs.

Without a mapping, each filename stem must match the student's exact code or document number. Matching is restricted to active students enrolled in the selected school and year. Ambiguous matches and multiple files targeting the same student are rejected; names are never used for fuzzy matching. Existing photos are skipped unless replacement was explicitly requested.

The optional mapping has exactly two columns, `identifier` and `file`. Store identifiers as text to preserve leading zeros. File names must exactly match the ZIP entries. Example:

```csv
identifier,file
00123456,IMG_001.jpg
00234567,IMG_002.jpg
```

The response supplies a job ID, preview token, per-file states and missing-student count. `GET /api/v1/photo-imports/<id>?schoolId=<uuid>` returns private status to the creating administrator. Invalid/unsupported image content may fail during background decoding even if filename matching succeeded.

## Confirm, progress and retry

`POST /api/v1/photo-imports/<id>?schoolId=<uuid>` uses JSON, same-origin headers and a new idempotency key:

```json
{"action":"confirm","previewToken":"<token>","confirmedCount":800}
```

The count must equal the reviewed READY items. Confirming revalidates the roster and active photos; a changed snapshot requires another upload/review. Confirmation persists before queue dispatch. Photo messages share the existing demo queue with reports using the `PHOTO_IMPORT` discriminator. Scheduled maintenance redispatches lost work with a five-minute dispatch delay. Each item is claimed atomically with a lease and fence. The actual photo update, audit record and DONE status commit together.

Poll status for READY, PROCESSING, DONE, FAILED, SKIPPED and REJECTED counts. `{"action":"retry"}` requeues retryable failures only, up to five attempts. Identity, permission, changed enrollment and changed-photo failures need another review instead of an automatic overwrite. A queued task also revalidates the administrator's active role, account epoch and MFA registration. Progress never marks a failed photo as successful.

Unconfirmed sources expire after 24 hours and confirmed sources after 72 hours. Scheduled maintenance deletes expired private source archives. Failed write attempts enqueue durable R2 cleanup without deleting referenced photos.

## Activation and review

Apply migration `060_bulk_photo_import` to the demo database before deploying this Worker. Scheduled maintenance runs when Hyperdrive and the private photos bucket are bound. Retain existing Hyperdrive, private PHOTOS_BUCKET and REPORTS_QUEUE bindings. No new paid product is required. Source object keys are private implementation details and are never returned in status responses.

The approved screen is integrated under Students → Annual roster → Cargar fotos en lote. Upload a ZIP, review exact matches and confirm the displayed count. Progress resumes within the same browser session; recoverable failures can be retried. An acknowledged confirmation or retry continues polling if its immediate status request fails. Migration 060 was applied to the isolated demo database on 2026-12-08 and its recorded checksum matches the source. Deployment is left to the existing CI/CD after push; no deployment verification was requested.
