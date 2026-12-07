# Cloudflare course demonstration

Objective: finish the isolated Cloudflare demonstration. Branch: feature/cloudflare-demo; delivery: single-pr (no PR requested).
Current unit: 6.2. Baseline: 1ca2040. Checks: focused identity-mail backend tests, typecheck, Worker build and independent verification.

## Specs

- S1 — Isolation: "Limita los cambios y el despliegue a esa copia."
- S2 — HTTPS: "Sirve la demo por HTTPS. Empieza con workers.dev."
- S3 — Current authorization: "puedes continuar ?, ya estan instalados todos los complementos , termina el 6.1". The confirmed hostname is demo.controldeasistenciampb.art (owner answered "ok" after the explicit hostname confirmation).
- S4 — Tool preference: "usa complemento no cf o cli".
- S5 — Remaining sequence: "esa tarea lo hay que sub dividir en sub tareas primero implementemos con brevo, pero priero noseria subdominio?, luego telegram, otra traea ya son cache y ci y cd".
- S6 — Brevo authorization: "la siguiente tarea terminalo". Implement the Brevo HTTPS transport for existing recovery/invitation mail and a bounded Worker consumer. Preserve SMTP, encrypted jobs, lease/fencing and sanitized failures. Live activation requires dedicated demo credentials and an approved test inbox; never invent or reuse school credentials.

Acceptance for 6.1: the confirmed hostname invokes asistencia-escolar-v3 over valid HTTPS; APP_URL and the synthetic seeder fallback use that origin; authentication accepts the canonical origin; existing bindings remain present. Preserve workers.dev as an entry point; authentication there follows the canonical-origin policy.

## Tasks

- [x] 5 — Synthetic roster, QR uniqueness, private photos, queued CSV to R2: previously verified and pushed in d79c494.
- [x] 6.1 — S1–S4: custom domain and canonical origin. Route: inline configuration; independent verification PASS (delivery risk item 5). Status: DONE; commit: 8e0d707 (feat(cloudflare): serve demo on its custom domain).
- [ ] 6.2 — S1, S4–S6: Brevo HTTPS API; local implementation verified, live activation PENDING_INPUT (dedicated API key, verified sender, approved inbox). Route: inline implementation; independent verification local PASS. Commit: feat(cloudflare): add Brevo identity mail delivery (recorded in Git).
- [ ] 6.3 — S5: Telegram; PENDING.
- [ ] 7 — S5: public-asset cache and CI/CD; PENDING.
- [ ] 8 — Workers AI; PENDING under earlier owner request.

## Log

- L1 — 2026-12-07 owner request: "puedes continuar ?, ya estan instalados todos los complementos , termina el 6.1".
- L2 — Reconciled this checkout with Engram #1880/#1884/#1886. The older task document in #1843 belongs to the earlier checkout and used D1; the owner later chose Neon PostgreSQL + Hyperdrive. This file restores the current task identity and sequence without treating historical D1 checkboxes as current.
- L3 — Baseline Git tree clean at d79c494. Cloudflare readback: active zone, confirmed hostname has no DNS record or Worker Domain; APP_URL still workers.dev. Existing assets, Hyperdrive, two R2 buckets, report Queue and SESSION_SECRET present. No mutations yet.
- L4 — No project skill registry found in Engram. Loaded installed Cloudflare/Workers and work-unit skills directly. RDD is off globally. Configuration-only unit: no meaningful new deterministic RED test; existing backend origin tests plus live HTTP evidence apply. Expected change size below 100 authored lines.
- L5 — Owner preference S4 applied: custom domain attached and APP_URL changed through the Cloudflare plugin (no cf deployment). Existing bindings inherited; readback confirmed identical names/types. Local config and seeder fallback updated.
- L6 — Typecheck passed; focused auth-http/access-http suites passed (2 files, 16 tests, 1.45s). Restricted-network HTTP probe failed DNS for both domains; authorized network retry passed. HTTPS login 200, anonymous me 401, canonical-origin empty login 422, foreign-origin login 403, workers.dev login 200. Synthetic CONTROL_STAFF login/me/logout returned 200 with Secure/HttpOnly cookies. No secrets printed.
- L7 — Independent odd-verify PASS: TLS 1.3, SAN matches hostname, certificate valid 2026-12-07 through 2027-03-07; plugin readback confirmed domain mapping, canonical origin and all seven binding names/types. No suites repeated. Parent spot check git diff --check passed. Disk skill registry located at .atl/skill-registry.md after Engram returned no registry.
- L8 — Rollback boundary: restore prior APP_URL in the two edited config/seeder files and through Worker settings; custom domain is managed in Cloudflare Domains & Routes. Removing that domain requires explicit owner permission. No schema or stored attendance changed. Next eligible task: 6.2.
- L9 — 2026-12-07 owner: "la siguiente tarea terminalo". Start 6.2. Read-only map found existing encrypted PostgreSQL mail jobs, 60-second fenced leases and six attempts. Reuse that queue and existing failure enum; add Brevo fetch transport and bounded scheduled dispatcher. SMTP remains supported. No mail configuration keys exist in .dev.vars; live activation is pending dedicated API key, verified sender and approved inbox. Forecast about 450 authored lines; existing single-pr strategy retained.
- L10 — Brevo transport and scheduled dispatcher implemented inline. New adapter and scheduler tests first failed because the corresponding modules did not exist; GREEN passed after implementation. Shared content/delivery extracted, SMTP preserved; Worker graph avoids importing nodemailer. Typecheck initially found union narrowing and a wrong cron factory name; corrected using installed configuration types.
- L11 — Final focused backend check: 8 suites, 41 tests passed, typecheck passed. New Brevo/scheduler tests cover protocol payload, stable idempotency key, timeout, sanitized errors, bounded batches, invitation flag and failure cleanup; SMTP config/CLI and affected staff/runtime/report regressions included. PostgreSQL integration suites not run: no schema/claim SQL changed, and no isolated local DB provided. Plugin read-only inspection confirmed only SESSION_SECRET and no remote schedule. No remote code, mail binding or schedule mutations performed.
- L12 — Independent odd-verify local PASS, live S6 pending credentials/sender/inbox. Fresh scratch dependency junction was denied, so authorized workspace build ran: npm run build:vinext exit 0, Build complete. Bundle exports scheduled and contains Brevo endpoint; no nodemailer/smtp-connection in emitted JS. No suites repeated. Generated next-env.d.ts kept locally and ignored. Build warnings: sourcemaps, chunk sizes, ineffective dynamic imports.
- L13 — Owner asked "a que hora la api o odnde se pone" with Brevo SMTP settings screenshot. Explained API key creation under Claves API y MCP and storage in ignored .dev.vars as BREVO_API_KEY, BREVO_FROM and BREVO_TEST_TO (owned/approved inbox); no key should be pasted into chat. Names-only check still finds these fields absent. Full 6.2 remains pending input, with no provider messages sent. Risk items 2, 4, 5 (secrets, async delivery, runtime/deployment). Existing single-pr strategy covers the roughly 400-line unit; no PR requested.
