import { readFileSync, readdirSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const root = '.cloudflare/output/v1';
const config = JSON.parse(readFileSync(`${root}/config.json`, 'utf8'));
const worker = JSON.parse(readFileSync(`${root}/workers/default/worker.config.json`, 'utf8'));
const expectedEnv = {
  ASSETS: { type: 'assets' },
  AI: { type: 'ai' },
  AI_ANALYSIS_ENABLED: { type: 'text', value: 'true' },
  AI_GATEWAY_ID: { type: 'text', value: 'default' },
  HYPERDRIVE: { type: 'hyperdrive', id: '1f872b74bb1b422c8aaf50c9babbe0e7' },
  REPORTS_BUCKET: { type: 'r2', name: 'asistenciaqr-cloudflare-demo-reports' },
  PHOTOS_BUCKET: { type: 'r2', name: 'asistenciaqr-cloudflare-demo-photos' },
  REPORTS_QUEUE: { type: 'queue', name: 'asistenciaqr-cloudflare-reports' },
  APP_URL: { type: 'text', value: 'https://demo.controldeasistenciampb.art' },
  SESSION_SECRET: { type: 'secret' }, IDENTITY_MAIL_KEY: { type: 'secret' }, BREVO_API_KEY: { type: 'secret' },
  IDENTITY_MAIL_ENABLED: { type: 'text', value: 'true' }, IDENTITY_MAIL_PROVIDER: { type: 'text', value: 'brevo' },
  STAFF_INVITATION_MAIL_ENABLED: { type: 'text', value: 'true' }, BREVO_FROM: { type: 'text', value: 'invitaciones@controldeasistenciampb.art' },
  TELEGRAM_NOTIFICATIONS_ENABLED: { type: 'text', value: 'true' },
  TELEGRAM_BOT_USERNAME: { type: 'text', value: 'controlaistenciacloudflare_bot' },
  TELEGRAM_DELIVERY_ENABLED_FROM: { type: 'text', value: '2026-12-08T00:56:46.374Z' },
  TELEGRAM_BOT_TOKEN: { type: 'secret' }, TELEGRAM_WEBHOOK_SECRET: { type: 'secret' },
};
const expectedTriggers = [
  { type: 'scheduled', schedule: '* * * * *' },
  { type: 'queue', name: 'asistenciaqr-cloudflare-reports', maxBatchSize: 5, maxBatchTimeout: 1, maxRetries: 3 },
];
const expectedObservability = {
  enabled: true,
  redactQueryString: true,
  logs: { enabled: true, headSamplingRate: 0.25 },
  traces: { enabled: true, headSamplingRate: 0.05 },
};
const valid = config.settings?.accountId === '5e02a205ae572073a80da505fd3338c3' &&
  config.buildContext?.mode === 'production' && config.buildContext?.isPreview === false &&
  isDeepStrictEqual(readdirSync(`${root}/workers`), ['default']) && worker.name === 'asistencia-escolar-v3' &&
  worker.compatibilityDate === '2026-12-07' && isDeepStrictEqual(worker.compatibilityFlags, ['nodejs_compat', 'fetch_redirect_error']) &&
  isDeepStrictEqual(worker.observability, expectedObservability) &&
  isDeepStrictEqual(worker.env, expectedEnv) && isDeepStrictEqual(worker.triggers, expectedTriggers) &&
  isDeepStrictEqual(worker.assets, { htmlHandling: 'none', notFoundHandling: 'none', runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'] }) &&
  readFileSync('public/_headers').equals(readFileSync(`${root}/workers/default/assets/_headers`));
if (!valid) throw new Error('Demo Worker build output does not match the approved deployment configuration.');
console.log('Demo Worker deployment configuration verified.');
