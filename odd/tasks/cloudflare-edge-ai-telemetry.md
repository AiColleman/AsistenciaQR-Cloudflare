# Cloudflare Free Tier Edge Cache, AI Gateway, and Telemetry

Objective: implement Package 1 on Cloudflare Free tier (immutable `/_next/static/*` cache, AI Gateway in front of Workers AI, observability sampling/query-redaction and zero-PII Analytics Engine adapter).
Branch: feature/cloudflare-demo · Delivery: single-pr (forecast ~260 authored lines) · Runner: focused vitest + `npm run typecheck` + `npm run build:vinext` + `node tools/check_cloudflare_deploy.mjs`

## Specs

- S1: «que otra arquitectura podemos impemntar a nuestro sistema de cloudware pero cpa gratuita» → «que me recomiendas implementar » → «adelnate paquete 1». Keep all changes within Cloudflare Free tier allowances, preserve Neon + Hyperdrive transactional truth, and run no frontend or browser tests.
- S2: Route Workers AI attendance analysis (`@cf/meta/llama-3.1-8b-instruct-fp8-fast`) through Cloudflare AI Gateway (`AI_GATEWAY_ID="default"`, auto-provisioned on Workers AI binding without extra secrets or paid plans), enabling response caching (`cacheTtl: 3600`, `skipCache: false`) and bounded non-PII metadata (`app`, `intent`) while preserving clean fallback when `AI_GATEWAY_ID` is unset and failing closed when malformed.
- S3: Configure Worker observability in `cloudflare.config.ts` and `tools/check_cloudflare_deploy.mjs` with `enabled: true`, `redactQueryString: true`, `logs: { enabled: true, headSamplingRate: 0.25 }`, and `traces: { enabled: true, headSamplingRate: 0.05 }`, and wire a fail-safe zero-PII Workers Analytics Engine telemetry adapter (`TELEMETRY?.writeDataPoint`) across HTTP boundaries, AI analysis, and scheduled tasks without binding `analyticsEngineDataset` in deploy config until the account-level Analytics Engine opt-in (currently HTTP 403 on `/analytics_engine/sql`) is enabled in Cloudflare Dashboard.
- S4: Expand `public/_headers` immutable one-year caching from `/_next/static/*.css` to `/_next/static/*` so fingerprinted JavaScript chunks, build manifests, and styles are served from Cloudflare edge cache while keeping `/workspace/*.css`, `/landing/*.css`, and `/workspace/school-crest.png` revalidation policies and never adding public cache rules to private HTML, `/api/*`, or student photos.

## Tasks

- [x] T1 — S1, S4: expand immutable static cache to `/_next/static/*` with header policy regression tests; route: direct inline; RED→GREEN `tests/unit/cloudflare-static-headers.test.ts` (1/1 PASS) + `typecheck` PASS; commit: `7984ac3`.
- [x] T2 — S1, S2: route Workers AI calls through AI Gateway (`AI_GATEWAY_ID="default"`) with zero-PII metadata, deploy guard update, and unit tests; route: direct inline; RED→GREEN `tests/unit/attendance-ai-gateway.test.ts` + AI regressions (17/17 PASS) + `typecheck` PASS; commit: `3d797f4`.
- [ ] T3 — S1, S3: enable observability sampling/query-redaction, zero-PII Workers Analytics Engine adapter, deploy guard verification, and docs; route: direct inline; commit: pending.

## Log

- L1: 2026-12-13 user requests verbatim: «que otra arquitectura podemos impemntar a nuestro sistema de cloudware pero cpa gratuita» → «que me recomiendas implementar » → «adelnate paquete 1».
- L2: Exploration findings: live Worker `asistencia-escolar-v3` currently runs with `observability: { enabled: true }` (100% logs, `redact_query_string: false`, `traces.enabled: false`). `GET /accounts/5e02a205ae572073a80da505fd3338c3/ai-gateway/gateways` returned `200 OK` (`[]`); Workers AI binding supports `gateway: { id: "default" }` auto-provisioning without remote pre-mutation. `POST /accounts/5e02a205ae572073a80da505fd3338c3/analytics_engine/sql` returned HTTP `403` despite `account-analytics.read`, indicating account-level Analytics Engine opt-in is not yet toggled in Dashboard (deploying a hard `analyticsEngineDataset` binding before opt-in risks `[10089] You need to enable Analytics Engine` under `cf deploy --no-provision`). Route chosen: `direct inline` (no parallel writer trigger; sequential execution required by `AGENTS.md`); independent `odd-verify` required at feature end for high-risk items 2 and 5.
- L3: T1 completed in `7984ac3` (92 net authored lines excluding tracking doc). Observed RED on `/_next/static/chunks/4eLamsXq.js` before updating `public/_headers`, then GREEN (1 test, 9ms) and `npm run typecheck` PASS. Added test to `.github/workflows/ci.yml`.
- L4: T2 completed in `3d797f4` (242 gross authored lines). Observed RED (missing module) before creating `attendance_ai_gateway.ts`, then GREEN across `attendance-ai-gateway.test.ts`, `attendance-ai-http.test.ts`, and `attendance-ai-prompt.test.ts` (3 files / 17 tests, 1.28s) plus `npm run typecheck` PASS.
