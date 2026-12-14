# Caché de borde, AI Gateway y telemetría sin PII en Cloudflare (Plan Gratuito)

Este documento resume el paquete de optimización en capa gratuita implementado sobre `asistencia-escolar-v3` sin modificar Neon PostgreSQL como única fuente transaccional de verdad.

## 1. Caché estática inmutable (`public/_headers`)

- `/_next/static/*`: `Cache-Control: public, max-age=31536000, immutable` cubre todos los bundles JS con hash, manifiestos de compilación, hojas CSS y recursos versionados servidos por Workers Static Assets sin invocar el Worker (`runWorkerFirst` excluye `/_next/static/*`).
- `/workspace/*.css` y `/landing/*.css`: `public, max-age=300, must-revalidate`.
- `/workspace/school-crest.png`: `public, max-age=86400, must-revalidate`.
- Las rutas dinámicas (`/api/*`, `/login`, `/workspace`, `/portal`, fotos privadas y PDFs en R2) conservan `Cache-Control: private, no-store`.

## 2. Cloudflare AI Gateway (`src/server/supervision/attendance_ai_gateway.ts`)

- `cloudflare.config.ts` define `AI_GATEWAY_ID = "default"`. Con el binding nativo `env.AI`, Cloudflare autentica internamente al Worker dentro de la cuenta y aprovisiona automáticamente el gateway `default` en la primera consulta sin requerir tokens extra ni planes de pago.
- Cada consulta válida de `runAttendanceAiAnalysis` envía `{ gateway: { id, skipCache: false, cacheTtl: 3600, metadata: { app: "asistencia-escolar-v3", intent } } }`.
- Como el prompt se construye exclusivamente con conteos verificados (`expected`, `entries`, `late`) del período consultado y sin nombres ni DNI, una consulta repetida con los mismos totales reutiliza la caché de AI Gateway durante 1 hora sin consumir las 10,000 neuronas diarias del plan gratuito; si ingresa un nuevo registro y cambian los conteos, el prompt cambia y obtiene una respuesta fresca automáticamente.
- Si `AI_GATEWAY_ID` está vacío o ausente en entornos locales, el adaptador invoca `env.AI.run(model, payload)` directamente; si contiene un identificador fuera de formato, falla cerrado con `503`.

## 3. Observabilidad con muestreo y Workers Analytics Engine (`src/server/operations/worker_telemetry.ts`)

- **Workers Logs & Traces (`cloudflare.config.ts`)**:
  - `enabled: true`
  - `redactQueryString: true` (elimina parámetros como `?schoolId=...` o tokens de las URLs registradas en logs y trazas).
  - `logs: { enabled: true, headSamplingRate: 0.25 }` y `traces: { enabled: true, headSamplingRate: 0.05 }` para proteger la cuota gratuita compartida de **0.5 GB/día** (retención 7 días).
- **Workers Analytics Engine (retención 90 días, cero PII)**:
  - `src/worker.ts` y `attendance_ai_gateway.ts` registran puntos no bloqueantes mediante `env.TELEMETRY?.writeDataPoint(...)`.
  - `classifyTelemetryRoute` agrupa cualquier URL en categorías fijas (`gate.confirm`, `gate.preview`, `telegram.webhook`, `supervision.attendance_ai`, `auth.login`, etc.), impidiendo estructuralmente que UUIDs, DNIs, correos, nombres o query strings lleguen a `blobs` o `indexes`.
  - **Activación del binding `TELEMETRY` en la cuenta**: la cuenta de demostración devolvió `HTTP 403` en `POST /accounts/.../analytics_engine/sql`, lo que indica que falta pulsar una sola vez **Enable Analytics Engine** en el panel de Cloudflare (**Compute / Workers & Pages → Analytics Engine**). Mientras no se pulse ese botón, `TELEMETRY` permanece opcional (no-op seguro) para evitar que `cf deploy --no-provision` falle con el código `10089`. Una vez habilitado en el dashboard, basta añadir `TELEMETRY: bindings.analyticsEngineDataset({ name: "asistenciaqr_cloudflare_telemetry" })` en `cloudflare.config.ts` y `expectedEnv` en `tools/check_cloudflare_deploy.mjs`.

### Consultas SQL de ejemplo (una vez habilitado `TELEMETRY`)

```sql
SELECT blob2 AS route_bucket, blob4 AS status_family, SUM(double1) AS requests, AVG(double3) AS avg_ms
FROM asistenciaqr_cloudflare_telemetry
WHERE blob1 = 'http'
GROUP BY route_bucket, status_family
ORDER BY requests DESC
```
