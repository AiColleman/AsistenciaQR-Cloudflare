# Synthetic history for Workers AI

The owner's demo has 810 enrolled synthetic students. Its academic year starts
on 2026-03-09. This fixture covers applicable school days through 2026-12-07,
leaving 2026-12-08 untouched. Workers AI currently reads Gate aggregates;
classroom sessions/results remain independent and are not seeded here.

`tools/synthetic_gate_history.ts` prints a JSON execution plan; it never opens a
database connection. Example:

```powershell
npx tsx tools/synthetic_gate_history.ts --help
npx tsx tools/synthetic_gate_history.ts --json-plan <roster-md5>
```

Use the exact school/year/actor/gate point allowlisted in the module. Obtain
`rosterFingerprintSql` through the authorized Neon connection, then review the
plan and execute each month's `statements` in a single transaction through the
Neon connector. Never run `sim:history`: it deletes/replaces school history and
creates unrelated credentials and photos.

The plan verifies the school fixture, 810 synthetic DNI values, roster
fingerprint, annual enrollment and actor validity, past dates, active gate
point, effective schedules and a conservative database-size ceiling. A
structure lock and table locks protect the validated inputs during each month.
National holidays use the existing calendar constants; active school/level/
shift overrides and explicit calendar days retain their precedence.

Only newly inserted day/shift containers receive snapshots and entries.
Existing containers, even empty or open ones, are skipped in their entirety.
Entries are synthetic `MANUAL` / `DECLARED` observations with no credential ID;
arrival times and tardiness follow the configured historical schedule.
Presence and tardiness vary deterministically by student/day/month. Approved
Gate/ALL exemptions receive no simulated entry. Missing Gate entries mean
**no Gate registration**, not automatic classroom absence.

No existing record is updated/deleted, and no activation code, photo, credential,
outbox event or notification is created. Each snapshot contains
`syntheticFixture: gate-ai-v1`. Monthly transactions make retries additive;
if a later month fails, prior committed months remain intact.

Focused verification uses real loopback PostgreSQL with TEMP tables:

```powershell
npx vitest run tests/integration/synthetic-gate-history.test.ts
npm run typecheck -- --incremental false
```

After loading, compare day/expected/entry/late counts and verify
`late <= entries <= expected`, annual bounds, exact fixture membership and
unchanged notification/outbox/credential/photo counts. The AI accepts up to
366 days per query; the existing Gate graph accepts up to 95 days, so use
monthly or quarterly graph filters.

## Demo load receipt — 2026-12-08

Ten monthly transactions were applied through the authorized Neon connector.
Independent read-only verification confirmed:

| Measure | Result |
| --- | ---: |
| Enrolled synthetic students represented | 810 |
| School days, 2026-03-09 through 2026-12-07 | 187 |
| Gate day/shift containers | 374 |
| Expected student/day snapshots | 151,470 |
| Simulated Gate entries | 143,306 |
| Late entries | 17,221 |
| Primary entries / late | 84,875 / 10,251 |
| Secondary entries / late | 58,431 / 6,970 |
| Database size after load | 171,663,360 bytes |

There were zero invalid day/count invariants, foreign-year fixture tags,
exempt-student entries or fabricated QR observations. No rows were created for
2026-12-08 or later. Replaying the December transaction inserted 0 days,
0 expected snapshots and 0 entries.

Unchanged scoped side-table counts: outbox 1, Telegram dispatches 0, credentials
25, photos 810, family activation codes 21, classroom results 0, other-school
Gate entries 0. Count checks do not establish byte-for-byte equality; the SQL
has no UPDATE/DELETE and no side-table write.

To test AI, select 2026-03-09..2026-12-07 and ask which month had the most Gate
entries. The seeded result is September: **16,774 entries**. No AI model request
or notification send was performed by this load. This is fictional history,
not evidence of actual student attendance.
