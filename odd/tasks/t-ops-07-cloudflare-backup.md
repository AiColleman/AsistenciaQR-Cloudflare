# T-OPS-07 — Cloudflare backups
Branch: feature/cloudflare-demo · Delivery: ask-on-risk · Runner: focused backend tests
Status: in progress · Estimated size: above 400 authored lines

## Specs

- S1: «Respaldo diario de Neon PostgreSQL», «Respaldo incremental de fotografías y documentos», «Cifrado y protección contra borrados accidentales», «Eliminación automática después de siete días», «Recuperación manual de archivos», «Pruebas de restauración y documentación».
- S2: «esta bien» — retain deleted roster data in backups for up to seven days; definitive erasure must not affect other rosters.
- S3: Synthetic test data only; separate live activation, costs, and remote credentials require appropriate authorization.

## Tasks

- [x] T-OPS-07.1 — S1: authenticated archive containing database and objects; route: inline; commit: see git history.
- [ ] T-OPS-07.2 — S1–S2: consistent Neon export and R2 object inventory/copy with bounded processing; route: inline; commit: pending.
- [ ] T-OPS-07.3 — S1–S2: scheduling, retention, authorization and isolated recovery; route: inline; commit: pending.
- [ ] T-OPS-07.4 — S1–S3: independent verification, documentation and activation readiness; route: inline; commit: pending.

## Log

- L1: «haber hazlo» — implement the previously proposed backups.
- L2: «esta bien» — owner approves seven-day backup retention following normal roster deletion.
- L3: Existing backup uses process memory, selected tables and manifest-only objects; its restore does not restore a real database or R2 objects. R2 deletion policy and independent restoration require explicit proof.
- L4: T-OPS-07.1 RED: missing archive module. GREEN: focused unit suite 4/4; typecheck PASS. Independent verification PASS for synthetic archive, with additional tampering and malformed-payload probes. This disconnected component holds data in memory; bounded processing is mandatory before real integration. RDD global disabled.
