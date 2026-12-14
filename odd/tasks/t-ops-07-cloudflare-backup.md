# T-OPS-07 — Cloudflare backups
Branch: feature/cloudflare-demo · Delivery: ask-on-risk / stacked-to-main · Runner: focused backend tests
Status: in progress · Estimated size: above 400 authored lines

## Specs

- S1: «Respaldo diario de Neon PostgreSQL», «Respaldo incremental de fotografías y documentos», «Cifrado y protección contra borrados accidentales», «Eliminación automática después de siete días», «Recuperación manual de archivos», «Pruebas de restauración y documentación».
- S2: «esta bien» — retain deleted roster data in backups for up to seven days; definitive erasure must not affect other rosters.
- S3: Synthetic test data only; separate live activation, costs, and remote credentials require appropriate authorization.

## Tasks

- [x] T-OPS-07.1 — S1: authenticated archive containing database and objects; route: inline; commit: dae922e.
- [ ] T-OPS-07.2 — S1–S2: consistent Neon export and R2 object inventory/copy with bounded processing; route: inline; commit: pending.
- [ ] T-OPS-07.3 — S1–S2: scheduling, retention, authorization and isolated recovery; route: inline; commit: pending.
- [ ] T-OPS-07.4 — S1–S3: independent verification, documentation and activation readiness; route: inline; commit: pending.

## Log

- L1: «haber hazlo» — implement the previously proposed backups.
- L2: «esta bien» — owner approves seven-day backup retention following normal roster deletion.
- L3: Existing backup uses process memory, selected tables and manifest-only objects; its restore does not restore a real database or R2 objects. R2 deletion policy and independent restoration require explicit proof.
- L4: T-OPS-07.1 RED: missing archive module. GREEN: focused unit suite 4/4; typecheck PASS. Independent verification PASS for synthetic archive, with additional tampering and malformed-payload probes. This disconnected component holds data in memory; bounded processing is mandatory before real integration. RDD global disabled.
- L5: T-OPS-07.2 started with archive size limits; verifier found an encoded-size mismatch and the correction now rejects excessive payloads and object counts. Focused suite 6/6 PASS and independent targeted reproduction PASS. Archive fragmentation, Neon export and R2 snapshot coordination remain unimplemented.
- L6: A single R2 object's age cannot determine deletion when recent snapshots still reference it. PostgreSQL snapshot does not freeze R2; changed or deleted source objects must make a snapshot fail. Existing R2 photos may include sensitive data in object keys.
- L7: Owner selected «al main» for stacked-to-main delivery. This selection does not authorize push, pull request, merge, deployment or access to remote credentials.
- L8: Added a local repeatable-read snapshot coordinator. Focused unit tests 3/3 PASS. A synthetic local PostgreSQL 18 integration confirmed that pg_dump and the inventory see the same snapshot despite a concurrent insert (1/1 PASS, 5.87 s); after isolating the pg_dump environment, the test passed again (1/1, 2.29 s). Typecheck PASS. Independent verification PASS after correcting inherited libpq environment risk. Actual dump adapter, R2 inventory/copy, fragmentation, retention and restoration remain pending.
- L9: Synthetic PostgreSQL server stopped. Automated approval rejected deletion of its temporary cluster; the directory remains in system temp. No production or remote data were accessed.
- L10: Owner approved focused PostgreSQL tests lasting more than two seconds and selected stacked-to-main. PostgreSQL streaming dump adapter passed synthetic integration (2/2) and typecheck. Independent verification identified a stalled-stream failure; regression test passed after abort correction and targeted recheck PASS. Remote TLS negotiation has not been tested.
- L11: Owner requested «detente ya no lo impelmente mas adelante ya lo implemetas guarda todo estoe n un comit». Stop with T-OPS-07.2 incomplete. The R2 inventory module was just written after its RED test; GREEN, SQL integration, security verification, bounded copy, R2/Neon integration, incremental retention and restoration remain pending. No remote activation or push occurred in this session.
