# Private documents on Cloudflare

The Worker renders QR matrices and PDF/ZIP bytes in memory. It serves private
downloads through authenticated API routes; R2 objects do not have public URLs.
No local filesystem is used for document persistence in the Worker.

| Artifact | R2 bucket | Object key | Neon reference |
| --- | --- | --- | --- |
| Individual student card PDF | `asistenciaqr-cloudflare-demo-reports` | `credentials/schools/{schoolId}/cards/{credentialId}.pdf` | `app.student_qr_credentials.pdf_artifact_path`, `pdf_checksum` |
| Student section batch PDF | same reports bucket | `credentials/schools/{schoolId}/batches/{batchId}.pdf` | `app.card_batches.pdf_artifact_path`, `pdf_checksum` |
| Family linkage PDF or ZIP | same reports bucket | `family-flyers/{schoolId}/{academicYearId}/{batchId}-{ciphertextSha256}.enc` | `app.family_flyer_batches.r2_object_key`, `r2_checksum` |
| Student original and thumbnail | `asistenciaqr-cloudflare-demo-photos` | `photos/{DNI}-{schoolId}/{studentId}/...` for new uploads; legacy UUID keys remain | `app.student_photos.r2_image_key`, `r2_thumbnail_key` |
| Report export | reports bucket | existing export object key | `app.exports.r2_object_key` |

Student card references retain their existing logical `/storage/schools/...`
paths; the storage adapter maps these to `credentials/schools/...` in R2.
Their SHA-256 checksum is verified on download. R2 responses use
`private, no-store` metadata. Node development retains the existing filesystem
adapter; a Worker missing its reports binding fails closed.

Family PDF and ZIP artifacts keep the existing AES-256-GCM envelope, bound to
the school and batch ID. The key does not contain names, DNI or activation codes.
Issuance commits the codes, masked idempotency acknowledgement and encrypted
staging bytes in Neon first. Only after that transaction commits does the API
copy the ciphertext to R2, read it back, verify its SHA-256 and authenticate the
envelope. It then atomically replaces `encrypted_pdf` with the R2 reference.
No R2 call occurs inside the issuance transaction.

If copying fails, the request returns an error while the durable encrypted
staging copy remains available for retry with the **same Idempotency-Key**.
Retry adopts/downloads the same batch without generating new activation codes.
Existing family batches move to R2 when issued or downloaded through the API;
this change does not bulk-migrate old or expired batches. Local development
without Cloudflare bindings keeps the existing encrypted database storage.

Migration `064_family_flyer_r2` is required before deploying the family adapter.
The database constraint permits exactly one durable representation: staging
bytes or a scoped R2 reference. Rollback refuses to discard offloaded references;
restore those encrypted objects to Neon before a schema rollback.

Pre-existing limitations: roster deletion and database backups do not yet own
all family flyer/card artifacts. This change does not claim complete document
erasure, object backup coverage or direct-R2 synchronization. Student photo
migration remains stopped at the owner's request.
